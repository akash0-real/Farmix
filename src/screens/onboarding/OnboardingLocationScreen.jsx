import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import Tts from 'react-native-tts';
import { useUser } from '../../context/UserContext';
import { t } from '../../languages/uiText';
import { getTtsCode } from '../../languages/languageConfig';
import {
  destroyVoiceSession,
  startVoiceSession,
} from '../../services/voiceAssistantService';
import { minimal } from '../../theme/theme';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const STATE_TRANSLATIONS = {
  Hindi: {
    'Andhra Pradesh': 'आंध्र प्रदेश',
    'Arunachal Pradesh': 'अरुणाचल प्रदेश',
    Assam: 'असम',
    Bihar: 'बिहार',
    Chhattisgarh: 'छत्तीसगढ़',
    Goa: 'गोवा',
    Gujarat: 'गुजरात',
    Haryana: 'हरियाणा',
    'Himachal Pradesh': 'हिमाचल प्रदेश',
    Jharkhand: 'झारखंड',
    Karnataka: 'कर्नाटक',
    Kerala: 'केरल',
    'Madhya Pradesh': 'मध्य प्रदेश',
    Maharashtra: 'महाराष्ट्र',
    Manipur: 'मणिपुर',
    Meghalaya: 'मेघालय',
    Mizoram: 'मिजोरम',
    Nagaland: 'नागालैंड',
    Odisha: 'ओडिशा',
    Punjab: 'पंजाब',
    Rajasthan: 'राजस्थान',
    Sikkim: 'सिक्किम',
    'Tamil Nadu': 'तमिलनाडु',
    Telangana: 'तेलंगाना',
    Tripura: 'त्रिपुरा',
    'Uttar Pradesh': 'उत्तर प्रदेश',
    Uttarakhand: 'उत्तराखंड',
    'West Bengal': 'पश्चिम बंगाल',
  },
  Kannada: {
    'Andhra Pradesh': 'ಆಂಧ್ರ ಪ್ರದೇಶ',
    'Arunachal Pradesh': 'ಅರುಣಾಚಲ ಪ್ರದೇಶ',
    Assam: 'ಅಸ್ಸಾಂ',
    Bihar: 'ಬಿಹಾರ',
    Chhattisgarh: 'ಛತ್ತೀಸ್‌ಗಢ',
    Goa: 'ಗೋವಾ',
    Gujarat: 'ಗುಜರಾತ್',
    Haryana: 'ಹರಿಯಾಣ',
    'Himachal Pradesh': 'ಹಿಮಾಚಲ ಪ್ರದೇಶ',
    Jharkhand: 'ಝಾರ್ಖಂಡ್',
    Karnataka: 'ಕರ್ನಾಟಕ',
    Kerala: 'ಕೇರಳ',
    'Madhya Pradesh': 'ಮಧ್ಯ ಪ್ರದೇಶ',
    Maharashtra: 'ಮಹಾರಾಷ್ಟ್ರ',
    Manipur: 'ಮಣಿಪುರ',
    Meghalaya: 'ಮೆಘಾಲಯ',
    Mizoram: 'ಮಿಜೋರಾಂ',
    Nagaland: 'ನಾಗಾಲ್ಯಾಂಡ್',
    Odisha: 'ಒಡಿಶಾ',
    Punjab: 'ಪಂಜಾಬ್',
    Rajasthan: 'ರಾಜಸ್ಥಾನ್',
    Sikkim: 'ಸಿಕ್ಕಿಂ',
    'Tamil Nadu': 'ತಮಿಳುನಾಡು',
    Telangana: 'ತೆಲಂಗಾಣ',
    Tripura: 'ತ್ರಿಪುರಾ',
    'Uttar Pradesh': 'ಉತ್ತರ ಪ್ರದೇಶ',
    Uttarakhand: 'ಉತ್ತರಾಖಂಡ',
    'West Bengal': 'ಪಶ್ಚಿಮ ಬಂಗಾಳ',
  },
  Tamil: {
    'Andhra Pradesh': 'ஆந்திரப் பிரதேசம்',
    'Arunachal Pradesh': 'அருணாச்சலப் பிரதேசம்',
    Assam: 'அசாம்',
    Bihar: 'பீகார்',
    Chhattisgarh: 'சத்தீஸ்கர்',
    Goa: 'கோவா',
    Gujarat: 'குஜராத்',
    Haryana: 'ஹரியானா',
    'Himachal Pradesh': 'இமாச்சலப் பிரதேசம்',
    Jharkhand: 'ஜார்கண்ட்',
    Karnataka: 'கர்நாடகா',
    Kerala: 'கேரளா',
    'Madhya Pradesh': 'மத்தியப் பிரதேசம்',
    Maharashtra: 'மகாராஷ்டிரா',
    Manipur: 'மணிப்பூர்',
    Meghalaya: 'மேகாலயா',
    Mizoram: 'மிசோரம்',
    Nagaland: 'நாகாலாந்து',
    Odisha: 'ஒடிஷா',
    Punjab: 'பஞ்சாப்',
    Rajasthan: 'ராஜஸ்தான்',
    Sikkim: 'சிக்கிம்',
    'Tamil Nadu': 'தமிழ்நாடு',
    Telangana: 'தெலங்கானா',
    Tripura: 'திரிபுரா',
    'Uttar Pradesh': 'உத்தரப் பிரதேசம்',
    Uttarakhand: 'உத்தரகாண்ட்',
    'West Bengal': 'மேற்கு வங்காளம்',
  },
  Telugu: {
    'Andhra Pradesh': 'ఆంధ్ర ప్రదేశ్',
    'Arunachal Pradesh': 'అరుణాచల ప్రదేశ్',
    Assam: 'అస్సాం',
    Bihar: 'బీహార్',
    Chhattisgarh: 'ఛత్తీస్‌గఢ్',
    Goa: 'గోవా',
    Gujarat: 'గుజరాత్',
    Haryana: 'హర్యానా',
    'Himachal Pradesh': 'హిమాచల్ ప్రదేశ్',
    Jharkhand: 'ఝార్ఖండ్',
    Karnataka: 'కర్ణాటక',
    Kerala: 'కేరళ',
    'Madhya Pradesh': 'మధ్య ప్రదేశ్',
    Maharashtra: 'మహారాష్ట్ర',
    Manipur: 'మణిపూర్',
    Meghalaya: 'మేఘాలయ',
    Mizoram: 'మిజోరం',
    Nagaland: 'నాగాలాండ్',
    Odisha: 'ఒడిశా',
    Punjab: 'పంజాబ్',
    Rajasthan: 'రాజస్థాన్',
    Sikkim: 'సిక్కిం',
    'Tamil Nadu': 'తమిళనాడు',
    Telangana: 'తెలంగాణ',
    Tripura: 'త్రిపుర',
    'Uttar Pradesh': 'ఉత్తర ప్రదేశ్',
    Uttarakhand: 'ఉత్తరాఖండ్',
    'West Bengal': 'పశ్చిమ బెంగాల్',
  },
  Punjabi: {
    'Andhra Pradesh': 'ਆਂਧ੍ਰਾ ਪ੍ਰਦੇਸ਼',
    'Arunachal Pradesh': 'ਅਰੁਣਾਚਲ ਪ੍ਰਦੇਸ਼',
    Assam: 'ਅਸਾਮ',
    Bihar: 'ਬਿਹਾਰ',
    Chhattisgarh: 'ਛੱਤੀਸਗੜ੍ਹ',
    Goa: 'ਗੋਆ',
    Gujarat: 'ਗੁਜਰਾਤ',
    Haryana: 'ਹਰਿਆਣਾ',
    'Himachal Pradesh': 'ਹਿਮਾਚਲ ਪ੍ਰਦੇਸ਼',
    Jharkhand: 'ਝਾਰਖੰਡ',
    Karnataka: 'ਕਰਨਾਟਕ',
    Kerala: 'ਕੇਰਲ',
    'Madhya Pradesh': 'ਮੱਧ ਪ੍ਰਦੇਸ਼',
    Maharashtra: 'ਮਹਾਰਾਸ਼ਟਰ',
    Manipur: 'ਮਣਿਪੁਰ',
    Meghalaya: 'ਮੇਘਾਲਯਾ',
    Mizoram: 'ਮਿਜ਼ੋਰਮ',
    Nagaland: 'ਨਾਗਾਲੈਂਡ',
    Odisha: 'ਓਡੀਸ਼ਾ',
    Punjab: 'ਪੰਜਾਬ',
    Rajasthan: 'ਰਾਜਸਥਾਨ',
    Sikkim: 'ਸਿੱਕਿਮ',
    'Tamil Nadu': 'ਤਾਮਿਲਨਾਡੂ',
    Telangana: 'ਤੇਲੰਗਾਨਾ',
    Tripura: 'ਤ੍ਰਿਪੁਰਾ',
    'Uttar Pradesh': 'ਉੱਤਰ ਪ੍ਰਦੇਸ਼',
    Uttarakhand: 'ਉੱਤਰਾਖੰਡ',
    'West Bengal': 'ਪੱਛਮੀ ਬੰਗਾਲ',
  },
  Malayalam: {
    'Andhra Pradesh': 'ആന്ധ്ര പ്രദേശ്',
    'Arunachal Pradesh': 'അറുണാചൽ പ്രദേശ്',
    Assam: 'അസം',
    Bihar: 'ബിഹാർ',
    Chhattisgarh: 'ഛത്തീസ്ഗഡ്',
    Goa: 'ഗോവ',
    Gujarat: 'ഗുജറാത്ത്',
    Haryana: 'ഹരിയാന',
    'Himachal Pradesh': 'ഹിമാചൽ പ്രദേശ്',
    Jharkhand: 'ജാർഖണ്ഡ്',
    Karnataka: 'കർണാടക',
    Kerala: 'കേരളം',
    'Madhya Pradesh': 'മധ്യപ്രദേശ്',
    Maharashtra: 'മഹാരാഷ്ട്ര',
    Manipur: 'മണിപ്പൂർ',
    Meghalaya: 'മേഘാലയ',
    Mizoram: 'മിസോറം',
    Nagaland: 'നാഗാലാൻഡ്',
    Odisha: 'ഒഡീഷ',
    Punjab: 'പഞ്ചാബ്',
    Rajasthan: 'രാജസ്ഥാൻ',
    Sikkim: 'സിക്കിം',
    'Tamil Nadu': 'തമിഴ്നാട്',
    Telangana: 'തെലങ്കാന',
    Tripura: 'ത്രിപുര',
    'Uttar Pradesh': 'ഉത്തർപ്രദേശ്',
    Uttarakhand: 'ഉത്തരാഖണ്ഡ്',
    'West Bengal': 'പശ്ചിമ ബംഗാൾ',
  },
  Marathi: {
    'Andhra Pradesh': 'आंध्र प्रदेश',
    'Arunachal Pradesh': 'अरुणाचल प्रदेश',
    Assam: 'आसाम',
    Bihar: 'बिहार',
    Chhattisgarh: 'छत्तीसगड',
    Goa: 'गोवा',
    Gujarat: 'गुजरात',
    Haryana: 'हरियाणा',
    'Himachal Pradesh': 'हिमाचल प्रदेश',
    Jharkhand: 'झारखंड',
    Karnataka: 'कर्नाटक',
    Kerala: 'केरळ',
    'Madhya Pradesh': 'मध्य प्रदेश',
    Maharashtra: 'महाराष्ट्र',
    Manipur: 'मणिपूर',
    Meghalaya: 'मेघालय',
    Mizoram: 'मिझोराम',
    Nagaland: 'नागालँड',
    Odisha: 'ओडिशा',
    Punjab: 'पंजाब',
    Rajasthan: 'राजस्थान',
    Sikkim: 'सिक्कीम',
    'Tamil Nadu': 'तामिळनाडू',
    Telangana: 'तेलंगणा',
    Tripura: 'त्रिपुरा',
    'Uttar Pradesh': 'उत्तर प्रदेश',
    Uttarakhand: 'उत्तराखंड',
    'West Bengal': 'पश्चिम बंगाल',
  },
  Bengali: {
    'Andhra Pradesh': 'আন্ধ্র প্রদেশ',
    'Arunachal Pradesh': 'অরুণাচল প্রদেশ',
    Assam: 'অসম',
    Bihar: 'বিহার',
    Chhattisgarh: 'ছত্তীসগড়',
    Goa: 'গোয়া',
    Gujarat: 'গুজরাত',
    Haryana: 'হরিয়ানা',
    'Himachal Pradesh': 'হিমাচল প্রদেশ',
    Jharkhand: 'ঝাড়খণ্ড',
    Karnataka: 'কর্নাটক',
    Kerala: 'কেরল',
    'Madhya Pradesh': 'মধ্য প্রদেশ',
    Maharashtra: 'মহারাষ্ট্র',
    Manipur: 'মণিপুর',
    Meghalaya: 'মেঘালয়',
    Mizoram: 'মিজোরাম',
    Nagaland: 'নাগাল্যান্ড',
    Odisha: 'ওডিশা',
    Punjab: 'পাঞ্জাব',
    Rajasthan: 'রাজস্থান',
    Sikkim: 'সিক্কিম',
    'Tamil Nadu': 'তামিলনাড়ু',
    Telangana: 'তেলেঙ্গানা',
    Tripura: 'ত্রিপুরা',
    'Uttar Pradesh': 'উত্তর প্রদেশ',
    Uttarakhand: 'উত্তরাখণ্ড',
    'West Bengal': 'পশ্চিমবঙ্গ',
  },
  Gujarati: {
    'Andhra Pradesh': 'આંધ્ર પ્રદેશ',
    'Arunachal Pradesh': 'અરુણાચલ પ્રદેશ',
    Assam: 'આસામ',
    Bihar: 'બિહાર',
    Chhattisgarh: 'છત્તીસગઢ',
    Goa: 'ગોવા',
    Gujarat: 'ગુજરાત',
    Haryana: 'હરિયાણા',
    'Himachal Pradesh': 'હિમાચલ પ્રદેશ',
    Jharkhand: 'ઝારખંડ',
    Karnataka: 'કર્ણાટક',
    Kerala: 'કેરળ',
    'Madhya Pradesh': 'મધ્ય પ્રદેશ',
    Maharashtra: 'મહારાષ્ટ્ર',
    Manipur: 'મણિપુર',
    Meghalaya: 'મેઘાલય',
    Mizoram: 'મિઝોરમ',
    Nagaland: 'નાગાલેન્ડ',
    Odisha: 'ઓડિશા',
    Punjab: 'પંજાબ',
    Rajasthan: 'રાજસ્થાન',
    Sikkim: 'સિક્કિમ',
    'Tamil Nadu': 'તમિલનાડુ',
    Telangana: 'તેલંગાણા',
    Tripura: 'ત્રિપુરા',
    'Uttar Pradesh': 'ઉત્તર પ્રદેશ',
    Uttarakhand: 'ઉત્તરાખંડ',
    'West Bengal': 'પશ્ચિમ બંગાળ',
  },
  Odia: {
    'Andhra Pradesh': 'ଆନ୍ଧ୍ର ପ୍ରଦେଶ',
    'Arunachal Pradesh': 'ଅରୁଣାଚଳ ପ୍ରଦେଶ',
    Assam: 'ଅସମ',
    Bihar: 'ବିହାର',
    Chhattisgarh: 'ଛତିଶଗଡ଼',
    Goa: 'ଗୋଆ',
    Gujarat: 'ଗୁଜରାଟ',
    Haryana: 'ହରିୟାଣା',
    'Himachal Pradesh': 'ହିମାଚଳ ପ୍ରଦେଶ',
    Jharkhand: 'ଝାରଖଣ୍ଡ',
    Karnataka: 'କର୍ଣ୍ଣାଟକ',
    Kerala: 'କେରଳ',
    'Madhya Pradesh': 'ମଧ୍ୟ ପ୍ରଦେଶ',
    Maharashtra: 'ମହାରାଷ୍ଟ୍ର',
    Manipur: 'ମଣିପୁର',
    Meghalaya: 'ମେଘାଳୟ',
    Mizoram: 'ମିଜୋରମ',
    Nagaland: 'ନାଗାଲ୍ୟାଣ୍ଡ',
    Odisha: 'ଓଡ଼ିଶା',
    Punjab: 'ପଞ୍ଜାବ',
    Rajasthan: 'ରାଜସ୍ଥାନ',
    Sikkim: 'ସିକ୍କିମ',
    'Tamil Nadu': 'ତାମିଳନାଡୁ',
    Telangana: 'ତେଲେଙ୍ଗାନା',
    Tripura: 'ତ୍ରିପୁରା',
    'Uttar Pradesh': 'ଉତ୍ତର ପ୍ରଦେଶ',
    Uttarakhand: 'ଉତ୍ତରାଖଣ୍ଡ',
    'West Bengal': 'ପଶ୍ଚିମ ବଙ୍ଗ',
  },
  Assamese: {
    'Andhra Pradesh': 'আন্ধ্ৰ প্ৰদেশ',
    'Arunachal Pradesh': 'অৰুণাচল প্ৰদেশ',
    Assam: 'অসম',
    Bihar: 'বিহাৰ',
    Chhattisgarh: 'ছত্তীসগড়',
    Goa: 'গোৱা',
    Gujarat: 'গুজৰাট',
    Haryana: 'হাৰিয়ানা',
    'Himachal Pradesh': 'হিমাচল প্ৰদেশ',
    Jharkhand: 'ঝাৰখণ্ড',
    Karnataka: 'কৰ্ণাটক',
    Kerala: 'কেৰেলা',
    'Madhya Pradesh': 'মধ্য প্ৰদেশ',
    Maharashtra: 'মহাৰাষ্ট্ৰ',
    Manipur: 'মণিপুৰ',
    Meghalaya: 'মেঘালয়',
    Mizoram: 'মিজোৰাম',
    Nagaland: 'নাগালেণ্ড',
    Odisha: 'ওডিশা',
    Punjab: 'পাঞ্জাব',
    Rajasthan: 'ৰাজস্থান',
    Sikkim: 'ছিক্কিম',
    'Tamil Nadu': 'তামিলনাডু',
    Telangana: 'তেলেংগানা',
    Tripura: 'ত্ৰিপুৰা',
    'Uttar Pradesh': 'উত্তৰ প্ৰদেশ',
    Uttarakhand: 'উত্তৰাখণ্ড',
    'West Bengal': 'পশ্চিমবংগ',
  },
  Urdu: {
    'Andhra Pradesh': 'آندھرا پردیش',
    'Arunachal Pradesh': 'اروناچل پردیش',
    Assam: 'آسام',
    Bihar: 'بہار',
    Chhattisgarh: 'چھتیس گڑھ',
    Goa: 'گوا',
    Gujarat: 'گجرات',
    Haryana: 'ہریانہ',
    'Himachal Pradesh': 'ہماچل پردیش',
    Jharkhand: 'جھارکھنڈ',
    Karnataka: 'کرناٹک',
    Kerala: 'کیرالا',
    'Madhya Pradesh': 'مدھیہ پردیش',
    Maharashtra: 'مہاراشٹر',
    Manipur: 'منی پور',
    Meghalaya: 'میگھالیہ',
    Mizoram: 'میزورم',
    Nagaland: 'ناگالینڈ',
    Odisha: 'اوڈیشہ',
    Punjab: 'پنجاب',
    Rajasthan: 'راجستھان',
    Sikkim: 'سکم',
    'Tamil Nadu': 'تمل ناڈو',
    Telangana: 'تلنگانہ',
    Tripura: 'تریپورہ',
    'Uttar Pradesh': 'اتر پردیش',
    Uttarakhand: 'اتراکھنڈ',
    'West Bengal': 'مغربی بنگال',
  },
};

export default function OnboardingLocationScreen({ selectedLanguage, onNext, onBack }) {
  const { updateOnboardingData, onboardingData } = useUser();
  const [village, setVillage] = useState(onboardingData.village || '');
  const [district, setDistrict] = useState(onboardingData.district || '');
  const [state, setState] = useState(onboardingData.state || '');
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);

  const speakInSelectedLanguage = (message) => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();
    Tts.speak(message);
  };

  const getLocationMessage = () => (
    `${t(selectedLanguage, 'locationTitle')}. ${t(selectedLanguage, 'locationSubtitle')}`
  );

  const getLocalizedStateName = (stateName) => (
    STATE_TRANSLATIONS[selectedLanguage]?.[stateName] || stateName
  );

  useEffect(() => {
    const message = getLocationMessage();
    const timer = setTimeout(() => {
      speakInSelectedLanguage(message);
    }, 300);
    return () => {
      clearTimeout(timer);
      Tts.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage]);

  useEffect(() => {
    return () => {
      destroyVoiceSession();
    };
  }, []);

  const handleContinue = () => {
    if (!village.trim() || !district.trim() || !state) {
      setError(t(selectedLanguage, 'fillLocationDetails'));
      return;
    }
    updateOnboardingData({
      village: village.trim(),
      district: district.trim(),
      state,
    });
    onNext();
  };

  const speakHelp = () => {
    speakInSelectedLanguage(getLocationMessage());
  };

  const resolveStateFromTranscript = transcript => {
    const text = String(transcript || '').toLowerCase();
    return INDIAN_STATES.find(item => text.includes(item.toLowerCase())) || '';
  };

  const handleVoiceLocationInput = async () => {
    try {
      await startVoiceSession({
        locale: getTtsCode(selectedLanguage),
        autoStopMs: 7000,
        onStart: () => setIsListening(true),
        onEnd: () => setIsListening(false),
        onResults: transcript => {
          const value = String(transcript || '').trim();
          if (!value) return;

          if (!village.trim()) {
            setVillage(value);
            return;
          }

          if (!district.trim()) {
            setDistrict(value);
            return;
          }

          const matchedState = resolveStateFromTranscript(value);
          if (matchedState) {
            setState(matchedState);
            setError('');
          }
        },
        onError: () => {
          setIsListening(false);
        },
      });
    } catch (err) {
      setIsListening(false);
    }
  };

  const isDisabled = !village.trim() || !district.trim() || !state;

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 3-Segment Progress Bar (2/3) */}
          <View style={styles.progressBar}>
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            <View style={[styles.progressSegment, styles.progressSegmentActive]} />
            <View style={styles.progressSegment} />
          </View>

          {/* Navigation Row */}
          <View style={styles.navRow}>
            <Pressable
              style={({ pressed }) => [
                styles.backPressable,
                pressed && styles.buttonPressed,
              ]}
              onPress={onBack}
            >
              <Text style={styles.backText}>
                {t(selectedLanguage, 'backArrow')}
              </Text>
            </Pressable>

            <Text style={styles.stepText}>
              {t(selectedLanguage, 'locationStep')}
            </Text>

            <Pressable
              style={[
                styles.voiceButton,
                isListening && styles.voiceButtonListening,
              ]}
              onPress={speakHelp}
              onLongPress={handleVoiceLocationInput}
            >
              <Text
                style={[
                  styles.voiceButtonText,
                  isListening && styles.voiceButtonTextListening,
                ]}
              >
                {isListening
                  ? t(selectedLanguage, 'voiceListeningNow')
                  : t(selectedLanguage, 'tapToHear')}
              </Text>
            </Pressable>
          </View>

          {/* Editorial Heading */}
          <Text style={styles.title}>
            {t(selectedLanguage, 'locationTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {t(selectedLanguage, 'locationSubtitle')}
          </Text>

          {/* Stacked Fields */}
          <View style={styles.fieldsStack}>
            <View>
              <Text style={styles.inputLabel}>
                {t(selectedLanguage, 'villageLabel')}
              </Text>
              <TextInput
                style={styles.input}
                placeholder={t(selectedLanguage, 'villagePlaceholder')}
                placeholderTextColor={minimal.inkTertiary}
                value={village}
                onChangeText={text => {
                  setVillage(text);
                  setError('');
                }}
                autoCapitalize="words"
              />
            </View>

            <View>
              <Text style={styles.inputLabel}>
                {t(selectedLanguage, 'districtLabel')}
              </Text>
              <TextInput
                style={styles.input}
                placeholder={t(selectedLanguage, 'districtPlaceholder')}
                placeholderTextColor={minimal.inkTertiary}
                value={district}
                onChangeText={text => {
                  setDistrict(text);
                  setError('');
                }}
                autoCapitalize="words"
              />
            </View>

            <View>
              <Text style={styles.inputLabel}>
                {t(selectedLanguage, 'stateLabel')}
              </Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowStatePicker(true)}
                activeOpacity={0.85}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={state ? styles.pickerText : styles.pickerPlaceholder}>
                  {state
                    ? getLocalizedStateName(state)
                    : t(selectedLanguage, 'statePlaceholder')}
                </Text>
                <Text style={styles.pickerArrow}>▾</Text>
              </TouchableOpacity>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Bottom Continue Button */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.continueButton,
                isDisabled && styles.continueButtonDisabled,
                pressed && !isDisabled && styles.buttonPressed,
              ]}
              onPress={handleContinue}
              disabled={isDisabled}
            >
              <Text
                style={[
                  styles.continueButtonText,
                  isDisabled && styles.continueButtonTextDisabled,
                ]}
              >
                {t(selectedLanguage, 'continue')}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* State Picker Sheet */}
      {showStatePicker ? (
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowStatePicker(false)}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {t(selectedLanguage, 'selectState')}
            </Text>
            <ScrollView
              style={styles.stateList}
              showsVerticalScrollIndicator={false}
            >
              {INDIAN_STATES.map(item => {
                const isSelected = state === item;
                return (
                  <Pressable
                    key={item}
                    style={[
                      styles.stateItem,
                      isSelected && styles.stateItemActive,
                    ]}
                    onPress={() => {
                      setState(item);
                      setShowStatePicker(false);
                      setError('');
                    }}
                  >
                    <Text
                      style={[
                        styles.stateItemText,
                        isSelected && styles.stateItemTextActive,
                      ]}
                    >
                      {getLocalizedStateName(item)}
                    </Text>
                    {isSelected ? (
                      <Text style={styles.checkMark}>✓</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              style={({ pressed }) => [
                styles.modalCloseButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => setShowStatePicker(false)}
            >
              <Text style={styles.modalCloseText}>
                {t(selectedLanguage, 'close')}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: minimal.bg,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 28,
  },
  progressBar: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: minimal.border,
  },
  progressSegmentActive: {
    backgroundColor: minimal.accent,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backPressable: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: minimal.ink,
  },
  stepText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.inkTertiary,
  },
  voiceButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surface,
  },
  voiceButtonListening: {
    borderColor: minimal.danger,
    backgroundColor: minimal.dangerSoft,
  },
  voiceButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.inkSecondary,
  },
  voiceButtonTextListening: {
    color: minimal.danger,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: minimal.ink,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: minimal.inkSecondary,
    marginBottom: 24,
  },
  fieldsStack: {
    gap: 18,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: minimal.inkSecondary,
    marginBottom: 8,
  },
  input: {
    height: 52,
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '600',
    color: minimal.ink,
  },
  pickerButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 16,
  },
  pickerText: {
    fontSize: 16,
    color: minimal.ink,
    fontWeight: '600',
  },
  pickerPlaceholder: {
    fontSize: 16,
    color: minimal.inkTertiary,
    fontWeight: '600',
  },
  pickerArrow: {
    color: minimal.inkSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: minimal.danger,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  continueButton: {
    height: 54,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    backgroundColor: minimal.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: minimal.disabledBg,
  },
  continueButtonText: {
    color: minimal.accentInk,
    fontSize: 16,
    fontWeight: '700',
  },
  continueButtonTextDisabled: {
    color: minimal.disabledInk,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 24, 21, 0.45)',
  },
  modalContent: {
    backgroundColor: minimal.surface,
    borderTopLeftRadius: minimal.radii.sheet,
    borderTopRightRadius: minimal.radii.sheet,
    borderCurve: 'continuous',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    maxHeight: '72%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: minimal.ink,
    marginBottom: 14,
  },
  stateList: {
    maxHeight: 360,
  },
  stateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: minimal.surfaceMuted,
  },
  stateItemActive: {
    backgroundColor: minimal.accentSoft,
  },
  stateItemText: {
    fontSize: 16,
    color: minimal.ink,
    fontWeight: '500',
  },
  stateItemTextActive: {
    color: minimal.accent,
    fontWeight: '700',
  },
  checkMark: {
    color: minimal.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  modalCloseButton: {
    marginTop: 14,
    height: 50,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    backgroundColor: minimal.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: minimal.ink,
    fontSize: 15,
    fontWeight: '600',
  },
});
