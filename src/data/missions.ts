import { SpeakingMission } from "../types";

export const SPEAKING_MISSIONS: SpeakingMission[] = [
  {
    id: "ration_01",
    category: "ration_shop",
    titleEn: "At the Ration Shop",
    titleTe: "రేషన్ దుకాణం దగ్గర",
    sentenceEn: "Please give me two kilograms of rice and one packet of sugar.",
    sentenceTe: "దయచేసి నాకు రెండు కిలోల బియ్యం మరియు ఒక ప్యాకెట్ పంచదార ఇవ్వండి.",
    tipEn: "Say 'kilograms' clearly as 'ki-lo-grams'. Speak slowly with a smile.",
    tipTe: "'కిలోగ్రామ్స్' అనే పదాన్ని స్పష్టంగా చెప్పండి. ప్రశాంతంగా మాట్లాడండి."
  },
  {
    id: "bus_01",
    category: "bus",
    titleEn: "On the Village Bus",
    titleTe: "గ్రామం బస్సులో",
    sentenceEn: "How much is one ticket to Vijayawada bus station, brother?",
    sentenceTe: "అన్నా, విజయవాడ బస్టాండ్‌కి ఒక టిక్కెట్ ఎంత?",
    tipEn: "Notice how 'How much is' connects together smoothly.",
    tipTe: "'How much is' అనే పదాలను కలిపి స్పష్టంగా పలకండి."
  },
  {
    id: "doctor_01",
    category: "doctor",
    titleEn: "Visiting the Doctor",
    titleTe: "డాక్టర్ గారి దగ్గర",
    sentenceEn: "Doctor, I have had a headache and mild fever since yesterday morning.",
    sentenceTe: "డాక్టర్ గారు, నాకు నిన్న ఉదయం నుంచి తలనొప్పి మరియు కొద్దిగా జ్వరం ఉంది.",
    tipEn: "Stress the words 'headache' and 'fever' so the doctor hears clearly.",
    tipTe: "'headache' మరియు 'fever' పదాలపై కొంచెం శ్రద్ధ పెట్టి స్పష్టంగా చెప్పండి."
  },
  {
    id: "school_01",
    category: "school",
    titleEn: "At School Class",
    titleTe: "పాఠశాల తరగతి గదిలో",
    sentenceEn: "May I ask a question about yesterday's English homework, sir?",
    sentenceTe: "సార్, నిన్న ఇచ్చిన ఇంగ్లీష్ హోంవర్క్ గురించి నేను ఒక సందేహం అడగవచ్చా?",
    tipEn: "Start politely with 'May I ask...' with confident voice.",
    tipTe: "మర్యాదగా 'May I ask...' అని ధైర్యంగా ప్రారంభించండి."
  },
  {
    id: "directions_01",
    category: "directions",
    titleEn: "Asking Directions",
    titleTe: "దారి అడగడం",
    sentenceEn: "Excuse me, which road goes to the primary health center?",
    sentenceTe: "క్షమించండి, ప్రాథమిక ఆరోగ్య కేంద్రానికి ఏ దారి వెళ్తుంది?",
    tipEn: "Pause slightly after saying 'Excuse me'.",
    tipTe: "'Excuse me' చెప్పిన తర్వాత చిన్న విరామం ఇవ్వండి."
  },
  {
    id: "market_01",
    category: "market",
    titleEn: "At the Weekly Market",
    titleTe: "వారం సంతలో (మార్కెట్లో)",
    sentenceEn: "Are these fresh green vegetables grown in our village fields?",
    sentenceTe: "ఈ తాజా ఆకుకూరలు మన గ్రామం పొలాల్లో పండించినవేనా?",
    tipEn: "Pronounce 'vegetables' as three syllables: 'veg-ta-bles'.",
    tipTe: "'vegetables' అనే పదాన్ని స్పష్టంగా 'వెజ్-ట-బుల్స్' అని పలకండి."
  },
  {
    id: "bank_01",
    category: "bank",
    titleEn: "At the Bank / MeeSeva",
    titleTe: "బ్యాంకు లేదా మీసేవ కేంద్రంలో",
    sentenceEn: "I want to check the status of my student scholarship application.",
    sentenceTe: "నేను నా విద్యార్థి స్కాలర్‌షిప్ దరఖాస్తు స్థితిని తెలుసుకోవాలనుకుంటున్నాను.",
    tipEn: "Take your time speaking long words like 'scholarship' and 'application'.",
    tipTe: "'scholarship' మరియు 'application' వంటి పెద్ద పదాలను నిదానంగా చెప్పండి."
  },
  {
    id: "intro_01",
    category: "intro",
    titleEn: "Introducing Yourself",
    titleTe: "స్వయం పరిచయం చేసుకునేటప్పుడు",
    sentenceEn: "Hello, my name is Chinnu and I am studying in tenth standard.",
    sentenceTe: "నమస్కారం, నా పేరు చిన్ను మరియు నేను పదవ తరగతి చదువుతున్నాను.",
    tipEn: "Speak clearly and proudly when saying your class standard.",
    tipTe: "మీ తరగతి గురించి చెప్పేటప్పుడు గర్వంగా, స్పష్టంగా చెప్పండి."
  }
];

export const POSTCARD_PROMPTS = [
  {
    id: "prompt_1",
    en: "Introduce yourself: What class are you in and what do you like about your school?",
    te: "మీ పరిచయం: మీరు ఏ తరగతి చదువుతున్నారు, మీకు బడిలో ఏమి ఇష్టం?"
  },
  {
    id: "prompt_2",
    en: "Describe your favourite food cooked at home during village festivals.",
    te: "పండుగల సమయంలో మీ ఇంట్లో చేసే మీకు బాగా ఇష్టమైన వంటకం గురించి చెప్పండి."
  },
  {
    id: "prompt_3",
    en: "What is your dream job when you grow up after school?",
    te: "చదువు పూర్తయిన తర్వాత మీరు పెద్దయ్యాక ఏం కావాలనుకుంటున్నారు?"
  },
  {
    id: "prompt_4",
    en: "Describe one beautiful spot or tree in our village that you love visiting.",
    te: "మన గ్రామంలో మీరు చూడటానికి ఇష్టపడే అందమైన ప్రదేశం లేదా చెట్టు గురించి చెప్పండి."
  }
];
