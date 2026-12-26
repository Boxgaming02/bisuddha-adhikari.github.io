/* NEB Study Hub — Curriculum Data & Starter Content
 * BOOKS is copied verbatim from the Grade 12 NEB contents list in study-assistant.html.
 * Do not add or rename chapters.
 */
(function (root) {
  "use strict";

  const BOOKS = {"Physics": ["1. Rotational Dynamics and Oscillatory Motion", "2. Periodic Motion", "3. Fluid Mechanics", "4. First Law of Thermodynamics", "5. Second Law of Thermodynamics", "6. Wave Motion", "7. Mechanical Wave", "8. Waves in Pipes and Strings", "9. Acoustic Phenomenon", "10. Nature and Propagation of Light", "11. Interference of Light", "12. Diffraction", "13. Polarisation", "14. Electrical Circuits", "15. Thermoelectric Effect", "16. Magnetic Fields", "17. Magnetic Properties of Materials", "18. Electromagnetic Induction", "19. Alternating Current", "20. Electrons", "21. Photons", "22. Semiconductor Devices", "23. Quantization of Energy", "24. Radioactivity and Nuclear Reaction", "25. Recent Trends in Physics"], "Chemistry": ["1. Volumetric Analysis", "2. Ionic Equilibrium", "3. Chemical Kinetics", "4. Chemical Thermodynamics", "5. Electrochemistry", "6. Transition Metals", "7. Study of Heavy Metals", "8. Haloalkanes", "9. Haloarenes", "10. Alcohols", "11. Phenol", "12. Ethers", "13. Aldehydes and Ketones", "14. Carboxylic Acids and Their Derivatives", "15. Nitro Compounds", "16. Amines", "17. Organometallic Compounds", "18. Chemistry in the Service to Mankind", "19. Cement", "20. Paper and Pulp", "21. Nuclear Chemistry and Applications of Radioactivity"], "Biology": ["1.1 Plant Anatomy: Plant Anatomy", "2.1 Plant Physiology: Water Relation", "2.2 Plant Physiology: Photosynthesis", "2.3 Plant Physiology: Plant Respiration", "2.4 Plant Physiology: Plant Hormones", "2.5 Plant Physiology: Plant Growth and Movement", "3.1 Genetics: Genetic Materials", "3.2 Genetics: Mendelian Genetics", "3.3 Genetics: Linkage and Crossing Over", "3.4 Genetics: Mutation and Polyploidy", "4.1 Embryology: Asexual Reproduction", "4.2 Embryology: Sexual Reproduction", "5.1 Biotechnology: Biotechnology", "6.1 Animal Tissue: Animal Tissue", "7.1 Developmental Biology: Gametogenesis", "7.2 Developmental Biology: Development of Frog", "8.1 Human Biology: Digestive System", "8.2 Human Biology: Respiratory System", "8.3 Human Biology: Circulatory System", "8.4 Human Biology: Excretory System", "8.5 Human Biology: Nervous System", "8.6 Human Biology: Sense Organs", "8.7 Human Biology: Endocrinology", "8.8 Human Biology: Reproductive System", "9.1 Human Population and Health Disorder: Human Population", "9.2 Human Population and Health Disorder: Health Disorders", "10.1 Applied Biology: Application of Zoology", "10.2 Applied Biology: Microbial Diseases and Application of Microbiology"], "Mathematics": ["1. Permutation and Combination", "2. Binomial Theorem, Exponential and Logarithmic Series", "3. Elementary Group Theory", "4. Complex Number", "5. Polynomial Equations and Natural Numbers", "6. System of Linear Equations", "7. Inverse Circular Functions and Trigonometric Equation", "8. Conic Section", "9. Coordinates in Space", "10. Plane", "11. Product of Vectors", "12. Correlation and Regression Analysis", "13. Probability", "14. Derivatives", "15. Applications of Derivatives", "16. Antiderivative", "17. Differential Equations", "18. Computational Methods", "19. Mechanics", "20. Mathematics for Economics and Finance"], "Nepali": ["1. आमाको सपना (कविता)", "2. विरहिणी दमयन्ती (कथा)", "3. घनघस्याको उकालो काट्ता (नियात्रा)", "4. व्यावसायिक पत्र (व्यावहारिक लेखन)", "5. एक चिहान (उपन्यास)", "6. स्टिफन विलियम हकिङ (जीवनी)", "7. हामीलाई बोलाउँछन् हिमचुली (कविता)", "8. मातृत्व (कथा)", "9. गोर्खे (कथा)", "10. नेपाली पहिचान (संवाद)", "11. सहकारी (निबन्ध)", "12. जीवन मार्ग (रिपोर्ताजमूलक रचना)"], "English": ["Unit 1 Critical Thinking: Know Thyself", "Unit 2 Family: Family", "Unit 3 Sports: Euro 2020", "Unit 4 Technology: Hyperloop", "Unit 5 Education: A Story of My Childhood", "Unit 6 Money and Economy: QR Code", "Unit 7 Humour: Why Do We Laugh Inappropriately?", "Unit 8 Human Culture: Land of Plenty", "Unit 9 Ecology and Environment: Living in a Redwood Tree", "Unit 10 Career Opportunities: Presenting Yourself", "Unit 11 Hobbies: On Walking", "Unit 12 Animal World: The Medusa and the Snail", "Unit 13 History: After the World Trade Centre", "Unit 14 Human Rights: \"I am Sorry\" - The Hardest Three Words to Say", "Unit 15 Leisure and Entertainment: A Journey Back in Time", "Unit 16 Fantasy: The Romance of a Busy Broker", "Unit 17 War and Peace: Train to Pakistan", "Unit 18 Music and Creation: A Life of Sound and Silence", "Unit 19 Migration and Diaspora: Dediasporization - Homeland and Hostland", "Unit 20 Power and Politics: An Open Letter to Mary Daly", "Short Story: Neighbours", "Short Story: A Respectable Woman", "Short Story: A Devoted Son", "Short Story: The Treasure in the Forest", "Short Story: My Old Home", "Short Story: The Half-closed Eyes of the Buddha and the Slowly Sinking Sun", "Short Story: A Very Old Man with Enormous Wings", "Poem: A Day", "Poem: Every Morning I Wake", "Poem: I Was My Own Route", "Poem: The Awakening Age", "Poem: Soft Storm", "Essay: On Libraries", "Essay: Marriage as a Social Institution", "Essay: Knowledge and Wisdom", "Essay: Humility", "Essay: Human Rights and the Age of Inequality", "One-act Play: A Matter for Husband", "One-act Play: Facing Death", "One-act Play: The Bull"]};

  const SUBJECT_LIST = Object.keys(BOOKS);

  const LANGUAGES = {
    "en-US": { label: "English", name: "English", short: "English", scriptNote: "Reply in clear, simple English." },
    "ne-NP": { label: "नेपाली (Nepali)", name: "Nepali", short: "नेपाली", scriptNote: "Reply in Nepali using Devanagari script (use standard English scientific terms in brackets where helpful for NEB exams)." },
    "hi-IN": { label: "हिन्दी (Hindi)", name: "Hindi", short: "हिन्दी", scriptNote: "Reply in Hindi using Devanagari script (use standard English scientific terms in brackets where helpful for NEB exams)." }
  };

  const ANSWER_STYLES = {
    quick: {
      label: "Quick explanation",
      instruction: "Give a clear, student-friendly explanation under 250 words with one short example and key takeaways."
    },
    exam: {
      label: "Exam-style long answer",
      instruction: "Structure the response like a NEB board exam answer: definition, key points with headings, labeled diagram description or formula if needed, and a brief conclusion."
    },
    numerical: {
      label: "Step-by-step numerical",
      instruction: "Solve step by step: list Given values with SI units, Required quantity, Formula used, clear substitution, calculation, and final answer with unit."
    },
    practice: {
      label: "Practice questions",
      instruction: "Create 5 NEB-style practice questions on this topic (a mix of short and long questions) followed by brief answer hints."
    },
    compare: {
      label: "Compare / differences",
      instruction: "Explain the differences clearly in a point-by-point comparison table or numbered pairs suited for NEB exams."
    }
  };

  const QUICK_STARTERS = [
    { label: "Explain simply", text: "Explain this concept simply with one real-life example: " },
    { label: "Step-by-step", text: "Solve this problem step by step and explain each formula used: " },
    { label: "Exam points", text: "What are the most important NEB exam points to remember about " },
    { label: "Difference between", text: "Write the clear differences between " }
  ];

  const STARTER_FLASHCARDS = [
    {
      id: "starter-phys-1",
      grade: "12",
      subject: "Physics",
      deck: "Starter",
      front: "What is Moment of Inertia (I) and what is its SI unit?",
      back: "Moment of inertia is the rotational analogue of mass. It measures a rigid body's resistance to changes in rotational motion: I = Σ(m·r²). Its SI unit is kg·m²."
    },
    {
      id: "starter-chem-1",
      grade: "12",
      subject: "Chemistry",
      deck: "Starter",
      front: "State one key difference between Order of Reaction and Molecularity.",
      back: "Order is determined experimentally and can be zero, fractional, or a whole number. Molecularity is the number of colliding species in an elementary step and is always a positive whole number."
    },
    {
      id: "starter-bio-1",
      grade: "12",
      subject: "Biology",
      deck: "Starter",
      front: "Where do the Light Reaction and Dark Reaction (Calvin Cycle) of photosynthesis occur?",
      back: "Light reaction occurs in the thylakoid membranes (grana) of the chloroplast. Dark reaction (Calvin cycle) occurs in the stroma of the chloroplast."
    },
    {
      id: "starter-math-1",
      grade: "12",
      subject: "Mathematics",
      deck: "Starter",
      front: "Write the formulas for Permutation P(n, r) and Combination C(n, r). When is each used?",
      back: "P(n, r) = n! / (n - r)! is used when order matters. C(n, r) = n! / [r!(n - r)!] is used when order does not matter."
    },
    {
      id: "starter-nep-1",
      grade: "12",
      subject: "Nepali",
      deck: "Starter",
      front: "'आमाको सपना' कविताका कवि को हुन्?",
      back: "गोपालप्रसाद रिमाल। यो कविता क्रान्ति, परिवर्तन र उज्ज्वल भविष्यको आशासँग सम्बन्धित गद्य कविता हो।"
    },
    {
      id: "starter-eng-1",
      grade: "12",
      subject: "English",
      deck: "Starter",
      front: "Who wrote the short story \"A Devoted Son\" and who are its two main characters?",
      back: "Written by Anita Desai. The two main characters are Rakesh (the obedient doctor son) and his elderly father, Varma."
    }
  ];

  root.NEB_DATA = {
    BOOKS,
    SUBJECT_LIST,
    LANGUAGES,
    ANSWER_STYLES,
    QUICK_STARTERS,
    STARTER_FLASHCARDS
  };
})(typeof window !== "undefined" ? window : globalThis);
