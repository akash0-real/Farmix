import React from 'react';
import { Text, TextInput } from 'react-native';
import { act, create } from 'react-test-renderer';
import PreLoginScreen from '../../screens/PreLoginScreen';
import LoginScreen from '../../screens/LoginScreen';
import OnboardingNameScreen from '../../screens/onboarding/OnboardingNameScreen';
import OnboardingLocationScreen from '../../screens/onboarding/OnboardingLocationScreen';
import OnboardingFarmScreen from '../../screens/onboarding/OnboardingFarmScreen';
import { sendOtp, verifyOtp } from '../../services/firebaseService';
import { useUser } from '../../context/UserContext';
import { t } from '../../languages/uiText';

jest.mock('react-native-tts', () => ({
  setDefaultLanguage: jest.fn(),
  stop: jest.fn(),
  speak: jest.fn(),
}));

jest.mock('../../services/voiceAssistantService', () => ({
  detectLanguageFromTranscript: jest.fn(() => null),
  destroyVoiceSession: jest.fn(),
  extractDigitsFromSpeech: jest.fn(() => ''),
  startVoiceSession: jest.fn(() => Promise.resolve()),
  stopVoiceSession: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../services/firebaseService', () => ({
  sendOtp: jest.fn(),
  verifyOtp: jest.fn(),
}));

jest.mock('../../context/UserContext', () => ({
  useUser: jest.fn(),
}));

function getTextContent(node) {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (!node || !node.children) {
    return '';
  }
  return node.children.map(getTextContent).join('');
}

function findButtonByText(root, label) {
  const textNode = root
    .findAllByType(Text)
    .find(node => getTextContent(node.props.children) === label);
  if (!textNode) {
    throw new Error(`Text "${label}" not found`);
  }
  let current = textNode.parent;
  while (current) {
    if (current.props && typeof current.props.onPress === 'function') {
      return current;
    }
    current = current.parent;
  }
  throw new Error(`Pressable ancestor for "${label}" not found`);
}

function findInputByPlaceholder(root, placeholder) {
  const input = root
    .findAllByType(TextInput)
    .find(node => node.props.placeholder === placeholder);
  if (!input) {
    throw new Error(`TextInput with placeholder "${placeholder}" not found`);
  }
  return input;
}

describe('Auth and Onboarding redesigned screens', () => {
  let updateOnboardingData;
  let finishOnboarding;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    updateOnboardingData = jest.fn();
    finishOnboarding = jest.fn(() => Promise.resolve());
    useUser.mockReturnValue({
      onboardingData: {
        name: '',
        village: '',
        district: '',
        state: '',
        farmSize: '',
        farmType: '',
        crops: [],
      },
      updateOnboardingData,
      finishOnboarding,
    });
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('PreLoginScreen renders hero title and fires onGetStarted and onHaveAccount', async () => {
    const onGetStarted = jest.fn();
    const onHaveAccount = jest.fn();
    let tree;

    await act(async () => {
      tree = create(
        <PreLoginScreen
          selectedLanguage="English"
          onGetStarted={onGetStarted}
          onHaveAccount={onHaveAccount}
        />,
      );
    });

    const heroTitle = t('English', 'heroTitle');
    const titleNode = tree.root
      .findAllByType(Text)
      .find(node => getTextContent(node.props.children) === heroTitle);
    expect(titleNode).toBeTruthy();

    await act(async () => {
      findButtonByText(tree.root, t('English', 'getStarted')).props.onPress();
      findButtonByText(tree.root, t('English', 'haveAccount')).props.onPress();
    });

    expect(onGetStarted).toHaveBeenCalledTimes(1);
    expect(onHaveAccount).toHaveBeenCalledTimes(1);
    await act(async () => {
      tree.unmount();
    });
  });

  it('LoginScreen sends OTP for 10-digit phone and verifies 6-digit OTP', async () => {
    const confirmation = { confirm: jest.fn() };
    sendOtp.mockResolvedValue(confirmation);
    verifyOtp.mockResolvedValue({ user: { uid: 'u1' } });
    const onLoginSuccess = jest.fn();
    let tree;

    await act(async () => {
      tree = create(
        <LoginScreen
          selectedLanguage="English"
          onSelectLanguage={jest.fn()}
          onBack={jest.fn()}
          onLoginSuccess={onLoginSuccess}
        />,
      );
    });

    await act(async () => {
      findInputByPlaceholder(
        tree.root,
        t('English', 'enterPhoneNumber'),
      ).props.onChangeText('9876543210');
    });

    await act(async () => {
      await findButtonByText(tree.root, t('English', 'sendOtp')).props.onPress();
    });

    expect(sendOtp).toHaveBeenCalledWith('+919876543210');

    const otpHeading = tree.root
      .findAllByType(Text)
      .find(
        node => getTextContent(node.props.children) === t('English', 'enterOtp'),
      );
    expect(otpHeading).toBeTruthy();

    await act(async () => {
      findInputByPlaceholder(tree.root, '• • • • • •').props.onChangeText(
        '123456',
      );
    });

    await act(async () => {
      await findButtonByText(
        tree.root,
        t('English', 'verifyOtp'),
      ).props.onPress();
    });

    expect(verifyOtp).toHaveBeenCalledWith(confirmation, '123456');

    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(onLoginSuccess).toHaveBeenCalledTimes(1);

    await act(async () => {
      tree.unmount();
    });
  });

  it('OnboardingNameScreen saves name and calls onNext', async () => {
    const onNext = jest.fn();
    let tree;

    await act(async () => {
      tree = create(
        <OnboardingNameScreen selectedLanguage="English" onNext={onNext} />,
      );
    });

    await act(async () => {
      findInputByPlaceholder(
        tree.root,
        t('English', 'enterFullName'),
      ).props.onChangeText('Ramesh');
    });

    await act(async () => {
      findButtonByText(tree.root, t('English', 'continue')).props.onPress();
    });

    expect(updateOnboardingData).toHaveBeenCalledWith({ name: 'Ramesh' });
    expect(onNext).toHaveBeenCalledTimes(1);

    await act(async () => {
      tree.unmount();
    });
  });

  it('OnboardingLocationScreen saves village, district, and state then calls onNext', async () => {
    const onNext = jest.fn();
    let tree;

    await act(async () => {
      tree = create(
        <OnboardingLocationScreen
          selectedLanguage="English"
          onNext={onNext}
          onBack={jest.fn()}
        />,
      );
    });

    await act(async () => {
      findInputByPlaceholder(
        tree.root,
        t('English', 'villagePlaceholder'),
      ).props.onChangeText('Rampur');
      findInputByPlaceholder(
        tree.root,
        t('English', 'districtPlaceholder'),
      ).props.onChangeText('Pune');
    });

    await act(async () => {
      findButtonByText(
        tree.root,
        t('English', 'statePlaceholder'),
      ).props.onPress();
    });

    await act(async () => {
      findButtonByText(tree.root, 'Maharashtra').props.onPress();
    });

    await act(async () => {
      findButtonByText(tree.root, t('English', 'continue')).props.onPress();
    });

    expect(updateOnboardingData).toHaveBeenCalledWith({
      village: 'Rampur',
      district: 'Pune',
      state: 'Maharashtra',
    });
    expect(onNext).toHaveBeenCalledTimes(1);

    await act(async () => {
      tree.unmount();
    });
  });

  it('OnboardingFarmScreen submits farm size, farm type, and crops to finishOnboarding', async () => {
    const onComplete = jest.fn();
    let tree;

    await act(async () => {
      tree = create(
        <OnboardingFarmScreen
          selectedLanguage="English"
          onComplete={onComplete}
          onBack={jest.fn()}
        />,
      );
    });

    await act(async () => {
      findInputByPlaceholder(
        tree.root,
        t('English', 'farmSizePlaceholder'),
      ).props.onChangeText('5.5');
      findButtonByText(tree.root, t('English', 'irrigated')).props.onPress();
      findButtonByText(tree.root, t('English', 'wheat')).props.onPress();
    });

    await act(async () => {
      await findButtonByText(
        tree.root,
        t('English', 'completeSetup'),
      ).props.onPress();
    });

    expect(finishOnboarding).toHaveBeenCalledWith({
      farmSize: '5.5',
      farmType: 'irrigated',
      crops: ['wheat'],
      language: 'English',
    });

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);

    await act(async () => {
      tree.unmount();
    });
  });
});
