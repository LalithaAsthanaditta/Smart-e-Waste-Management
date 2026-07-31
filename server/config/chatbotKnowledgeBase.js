const knowledgeBase = {
  suggestedQuestions: [
    "How do I safely dispose of old batteries?",
    "Where is the nearest collection center?",
    "What is the laptop recycling process?",
    "How does the pickup scheduling work?",
    "How is hazardous waste handled?"
  ],
  faqs: [
    {
      keywords: ['battery', 'batteries', 'cell', 'cells', 'powerbank'],
      question: "How do I safely dispose of old batteries?",
      answer: "Batteries contain toxic heavy metals. Never dispose of them in regular household waste. Keep them in a dry, cool place and bring them to one of our Collection Centers, or request an e-waste pickup on our platform. Wrap their terminals with tape to prevent short circuits."
    },
    {
      keywords: ['laptop', 'computer', 'pc', 'notebook', 'macbook', 'desktop'],
      question: "What is the laptop recycling process?",
      answer: "When recycling a laptop or computer: 1. Back up all your personal data. 2. Perform a factory reset or hard drive data wipe for security. 3. Upload a photo on our platform to get an AI-assisted category classification and value prediction. 4. Submit a pickup request, and our team will collect it from your doorstep."
    },
    {
      keywords: ['hazardous', 'toxic', 'mercury', 'lead', 'acid', 'chemical'],
      question: "How is hazardous e-waste handled?",
      answer: "Hazardous components (like lead glass in CRTs, mercury in LCD backlights, and cadmium in older cells) are carefully dismantled in certified recycling facilities. They are segregated and processed in environment-controlled rooms to prevent toxic leakages into landfills or water systems."
    },
    {
      keywords: ['pickup', 'schedule', 'process', 'how it works', 'request'],
      question: "How does the pickup scheduling work?",
      answer: "It's easy! 1. Go to 'Create Request'. 2. Upload an image of the device; our AI will classify it and you can get an estimated resale value. 3. Describe its condition and submit. 4. Our admins will approve and schedule a pickup. You will receive an email confirmation with the date and assigned driver."
    },
    {
      keywords: ['center', 'centers', 'nearby', 'address', 'location', 'where'],
      question: "Where is the nearest collection center?",
      answer: "We have multiple certified collection centers. You can view the nearest centers dynamically by navigating to the 'Nearby Centers' tab on your dashboard, where the system will ask for your location and show centers within a 10km radius with distances and driving directions!"
    }
  ],
  defaultResponse: "Thank you for reaching out! I am the Smart E-Waste Disposal Assistant. I can help you with queries regarding battery disposal, laptop recycling, hazardous waste handling, our pickup process, and finding nearest collection centers. Could you please specify or rephrase your question?"
};

module.exports = knowledgeBase;
