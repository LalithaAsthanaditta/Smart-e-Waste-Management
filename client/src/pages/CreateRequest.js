import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './CreateRequest.css';

const CreateRequest = () => {
  const [formData, setFormData] = useState({
    deviceName: '',
    deviceCategory: '',
    condition: '',
    description: '',
    brand: '',
    age: ''
  });
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  // AI States
  const [isClassifying, setIsClassifying] = useState(false);
  const [aiPrediction, setAiPrediction] = useState(null);
  const [isPredictingValue, setIsPredictingValue] = useState(false);
  const [valuePrediction, setValuePrediction] = useState(null);

  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const mapPredictedToCategory = (predCat) => {
    if (!predCat) return '';
    const cat = predCat.toLowerCase();
    if (cat.includes('phone') || cat.includes('mobile')) return 'Mobile';
    if (cat.includes('laptop') || cat.includes('notebook')) return 'Laptop';
    if (cat.includes('battery')) return 'Battery';
    if (cat.includes('monitor') || cat.includes('screen') || cat.includes('television') || cat.includes('tv')) return 'Monitor';
    if (cat.includes('keyboard') || cat.includes('keypad')) return 'Keyboard';
    if (cat.includes('printer')) return 'Printer';
    if (cat.includes('tablet')) return 'Tablet';
    if (cat.includes('desktop')) return 'Desktop';
    return 'Other';
  };

  const handleImageChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 5) {
      setError('Maximum 5 images allowed');
      return;
    }
    
    setImages(files);
    setError('');

    // Generate local previews
    const previews = files.map(file => URL.createObjectURL(file));
    setImagePreviews(previews);

    // Auto-run AI Classification on the first image
    if (files.length > 0) {
      const firstImage = files[0];
      setIsClassifying(true);
      setAiPrediction(null);

      const classifyData = new FormData();
      classifyData.append('image', firstImage);

      try {
        const res = await axios.post('/api/ai/classify', classifyData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });

        const { predictedCategory, predictionConfidence } = res.data;
        
        setAiPrediction({
          category: predictedCategory,
          confidence: predictionConfidence
        });

        // Map and auto-fill category field
        const mappedCategory = mapPredictedToCategory(predictedCategory);
        setFormData(prev => ({
          ...prev,
          deviceCategory: mappedCategory,
          // Pre-populate device name if empty
          deviceName: prev.deviceName || `${predictedCategory} Device`
        }));

      } catch (err) {
        console.error('AI classification failed:', err);
        // Silent fail - user can select category manually
      } finally {
        setIsClassifying(false);
      }
    }
  };

  const handleEstimateValue = async () => {
    const { deviceCategory, brand, age, condition } = formData;
    
    if (!deviceCategory || !brand || age === '' || !condition) {
      setError('Please fill Category, Brand, Age, and Condition to estimate value');
      return;
    }

    setIsPredictingValue(true);
    setValuePrediction(null);
    setError('');

    try {
      const res = await axios.post('/api/ai/value-predict', {
        deviceCategory,
        brand,
        age: parseInt(age),
        condition
      });

      setValuePrediction(res.data);
    } catch (err) {
      console.error('Value estimation failed:', err);
      setError('Failed to estimate value. Please try again.');
    } finally {
      setIsPredictingValue(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (images.length === 0) {
      setError('Please upload at least one image');
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('deviceName', formData.deviceName);
      formDataToSend.append('deviceCategory', formData.deviceCategory);
      formDataToSend.append('condition', formData.condition);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('brand', formData.brand || 'Generic');
      formDataToSend.append('age', formData.age || '1');
      
      // AI metrics
      if (aiPrediction) {
        formDataToSend.append('predictedCategory', aiPrediction.category);
        formDataToSend.append('predictionConfidence', aiPrediction.confidence);
      }
      if (valuePrediction) {
        formDataToSend.append('estimatedValue', valuePrediction.estimatedValue);
      }

      images.forEach((image) => {
        formDataToSend.append('images', image);
      });

      await axios.post('/api/requests', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess('Pickup request created successfully!');
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Create Pickup Request</h2>
        <p className="subtitle">Submit your e-waste device for pickup and recycling</p>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Images (Max 5)</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                required
              />
              
              {isClassifying && (
                <div className="ai-loading">
                  <span className="spinner-small"></span> AI analyzing image...
                </div>
              )}

              {aiPrediction && (
                <div className="ai-badge success-badge animate-pulse">
                  ✨ AI predicted: <strong>{aiPrediction.category}</strong> ({Math.round(aiPrediction.confidence * 100)}% confidence)
                </div>
              )}

              {imagePreviews.length > 0 && (
                <div className="image-previews-container">
                  {imagePreviews.map((url, idx) => (
                    <div key={idx} className="image-preview-wrapper">
                      <img src={url} alt={`Preview ${idx + 1}`} className="thumbnail-preview" />
                      <span className="image-index">{idx + 1}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Device Name</label>
              <input
                type="text"
                name="deviceName"
                value={formData.deviceName}
                onChange={handleChange}
                required
                placeholder="e.g., iPhone 12, Dell Laptop"
              />
            </div>
            
            <div className="form-group">
              <label>Device Category</label>
              <select
                name="deviceCategory"
                value={formData.deviceCategory}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>
                <option value="Mobile">Mobile</option>
                <option value="Laptop">Laptop</option>
                <option value="Desktop">Desktop</option>
                <option value="Tablet">Tablet</option>
                <option value="TV">TV</option>
                <option value="Monitor">Monitor</option>
                <option value="Battery">Battery</option>
                <option value="Keyboard">Keyboard</option>
                <option value="Printer">Printer</option>
                <option value="Other">Other</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Condition</label>
              <select
                name="condition"
                value={formData.condition}
                onChange={handleChange}
                required
              >
                <option value="">Select condition</option>
                <option value="Working">Working</option>
                <option value="Damaged">Damaged</option>
                <option value="Dead">Dead</option>
              </select>
            </div>

            <div className="form-group">
              <label>Brand</label>
              <input
                type="text"
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                placeholder="e.g., Apple, Samsung, Dell"
                required
              />
            </div>

            <div className="form-group">
              <label>Age of Device (Years)</label>
              <input
                type="number"
                name="age"
                min="0"
                max="30"
                value={formData.age}
                onChange={handleChange}
                placeholder="e.g., 2"
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              placeholder="Describe your device, any issues, key features, etc."
              rows="4"
            />
          </div>

          {/* Value Estimation Section */}
          <div className="value-estimation-section">
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={handleEstimateValue}
              disabled={isPredictingValue}
            >
              {isPredictingValue ? 'Predicting Value...' : 'Estimate Resale/Recycling Value'}
            </button>

            {valuePrediction && (
              <div className="value-results-card animate-fadeIn">
                <div className="value-result-item">
                  <span className="value-label">Estimated Resale Value</span>
                  <span className="value-amount resale-color">₹{valuePrediction.estimatedValue.toLocaleString('en-IN')}</span>
                </div>
                <div className="value-result-item">
                  <span className="value-label">Expected Recycling Value</span>
                  <span className="value-amount recycle-color">₹{valuePrediction.expectedRecyclingValue.toLocaleString('en-IN')}</span>
                </div>
                <p className="value-disclaimer">Values estimated using Random Forest Regressor based on brand, age, and condition.</p>
              </div>
            )}
          </div>
          
          <div className="submit-section">
            <button type="submit" className="btn btn-primary btn-large" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRequest;
