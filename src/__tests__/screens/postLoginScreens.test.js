import React from 'react';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import SplashScreen from '../../screens/SplashScreen';
import HomeScreen from '../../screens/HomeScreen';
import CropDoctorScreen from '../../screens/CropDoctorScreen';
import MandiPricesScreen from '../../screens/MandiPricesScreen';
import CommunityAlertScreen from '../../screens/CommunityAlertScreen';
import CommunityLessonsScreen from '../../screens/CommunityLessonsScreen';
import BuyerConnectScreen from '../../screens/BuyerConnectScreen';
import SoilAnalysisScreen from '../../screens/SoilAnalysisScreen';
import GovtSchemesScreen from '../../screens/GovtSchemesScreen';
import AppNavigator from '../../navigation/AppNavigator';

jest.mock('react-native-tts', () => ({
  setDefaultLanguage: jest.fn(),
  stop: jest.fn(),
  speak: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(() => Promise.resolve({ didCancel: true })),
  launchImageLibrary: jest.fn(() => Promise.resolve({ didCancel: true })),
}));

jest.mock('../../context/UserContext', () => ({
  useUser: jest.fn(),
}));

jest.mock('../../services/alertService', () => ({
  getCommunityAlerts: jest.fn(() => [
    {
      id: 'alert-1',
      title: 'Leaf Rust Watch',
      message: 'Inspect lower wheat leaves for rust spots.',
      severity: 'moderate',
      radiusKm: 10,
      locationName: 'Pune, Maharashtra',
      createdAt: '2026-12-05T10:00:00.000Z',
      reportCount: 2,
      confirmedCount: 1,
      type: 'disease',
    },
  ]),
  subscribeToCommunityAlerts: jest.fn(() => jest.fn()),
  publishDiseaseAlert: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../services/weatherService', () => ({
  fetchWeatherByLocation: jest.fn(() =>
    Promise.resolve({
      temperatureC: 28,
      feelsLikeC: 29,
      humidityPercent: 58,
      windKmh: 12,
      conditionKey: 'weatherClearSky',
      locationName: 'Pune, Maharashtra',
    }),
  ),
}));

jest.mock('../../services/mandiApi', () => ({
  fetchMandiPrices: jest.fn(() =>
    Promise.resolve([
      {
        id: 'mandi-1',
        crop: 'Wheat',
        market: 'Pune Mandi',
        district: 'Pune',
        state: 'Maharashtra',
        minPrice: 2100,
        maxPrice: 2400,
        modalPrice: 2250,
        unit: 'Quintal',
      },
    ]),
  ),
}));

jest.mock('../../services/translationService', () => ({
  translateCropDoctorResult: jest.fn(res => Promise.resolve(res)),
  translateMandiItems: jest.fn(items => Promise.resolve(items)),
  translateAlerts: jest.fn(alerts => Promise.resolve(alerts)),
  translateGovtSchemes: jest.fn(schemes => Promise.resolve(schemes)),
}));

jest.mock('../../services/offlineCache', () => ({
  cacheMandiPrices: jest.fn(),
  getCachedMandiPrices: jest.fn(() => Promise.resolve(null)),
  formatTimeAgo: jest.fn(() => 'just now'),
}));

jest.mock('../../services/priceAnalysisService', () => ({
  analyzePrices: jest.fn(() =>
    Promise.resolve({
      recommendation: 'Hold',
      summary: 'Prices are steady across nearby mandis.',
    }),
  ),
  formatPrice: jest.fn(value => `₹${value}`),
}));

jest.mock('../../services/cropDoctorService', () => ({
  detectCropDiseaseAI: jest.fn(() =>
    Promise.resolve({
      diseaseName: 'Leaf Rust',
      severity: 'Moderate',
      confidence: '90%',
      treatment: [],
      prevention: [],
    }),
  ),
}));

jest.mock('../../services/tensorflowService', () => ({
  initTensorFlow: jest.fn(() => Promise.resolve(true)),
  detectDiseaseOffline: jest.fn(() => Promise.resolve(null)),
  isOfflineDetectionAvailable: jest.fn(() => true),
}));

jest.mock('../../services/soilAnalysisService', () => ({
  analyzeSoil: jest.fn(() =>
    Promise.resolve({
      soilType: 'Loam',
      phEstimate: 'Neutral',
      moisture: 'Moist',
      recommendations: [],
    }),
  ),
}));

jest.mock('../../services/communityLessonsService', () => ({
  getCommunityLessons: jest.fn(() =>
    Promise.resolve([
      {
        id: 'lesson-1',
        farmerName: 'Ramesh',
        crop: 'wheat',
        locationName: 'Pune, Maharashtra',
        problem: 'Early yellowing',
        tried: 'Reduced irrigation',
        worked: 'Foliar zinc spray',
        helpfulCount: 3,
        verifiedOutcome: true,
        createdAt: '2026-12-04T10:00:00.000Z',
      },
    ]),
  ),
  postCommunityLesson: jest.fn(() => Promise.resolve()),
  markLessonHelpful: jest.fn(() => Promise.resolve([])),
  verifyLessonOutcome: jest.fn(() => Promise.resolve([])),
}));

jest.mock('../../services/rewardsService', () => ({
  getRewards: jest.fn(() =>
    Promise.resolve({
      points: 40,
      lessonsCount: 1,
      helpfulCount: 2,
      verifiedCount: 1,
    }),
  ),
  getCurrentBadge: jest.fn(() => ({ id: 'seed', label: 'Seed', minPoints: 0 })),
  getNextBadge: jest.fn(() => ({
    id: 'sprout',
    label: 'Sprout',
    minPoints: 50,
  })),
  formatBadge: jest.fn(badge => badge?.label || 'Seed'),
  addLessonPoints: jest.fn(() => Promise.resolve()),
  addHelpfulPoints: jest.fn(() => Promise.resolve()),
  addVerifiedOutcomePoints: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../services/buyerService', () => ({
  getNearbyBuyers: jest.fn(() => [
    {
      id: 'buyer-1',
      name: 'Sahyadri FPO',
      type: 'FPO',
      distanceKm: 12,
      pricePerQuintal: 2350,
      transportCostPerKm: 15,
      verified: true,
      location: 'Pune',
      crops: ['wheat'],
    },
  ]),
  estimateEarnings: jest.fn(() => ({
    gross: 23500,
    transport: 180,
    net: 23320,
  })),
}));

jest.mock('../../services/voiceAssistantService', () => ({
  destroyVoiceSession: jest.fn(),
  parseVoiceCommand: jest.fn(() => null),
  startVoiceSession: jest.fn(() => Promise.resolve()),
  stopVoiceSession: jest.fn(() => Promise.resolve()),
}));

const { useUser } = require('../../context/UserContext');

async function smokeMount(element) {
  let tree;
  await act(async () => {
    tree = create(element);
  });
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  expect(tree.root.findAllByType(Text).length).toBeGreaterThan(0);
  await act(async () => {
    tree.unmount();
  });
}

describe('Post-login redesigned screens smoke suite', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    useUser.mockReturnValue({
      user: {
        uid: 'user-1',
        name: 'Ramesh',
        village: 'Rampur',
        district: 'Pune',
        state: 'Maharashtra',
        farmSize: '5.5',
        farmType: 'irrigated',
        crops: ['wheat'],
        language: 'English',
        onboardingCompleted: true,
      },
    });
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('mounts SplashScreen cleanly', async () => {
    await smokeMount(<SplashScreen />);
  });

  it('mounts HomeScreen cleanly', async () => {
    await smokeMount(
      <HomeScreen
        selectedLanguage="English"
        onCropDoctor={jest.fn()}
        onMandi={jest.fn()}
        onAlerts={jest.fn()}
        onCommunityLessons={jest.fn()}
        onBuyerConnect={jest.fn()}
        onSoilAnalysis={jest.fn()}
        onGovtSchemes={jest.fn()}
        onLogout={jest.fn()}
      />,
    );
  });

  it('mounts CropDoctorScreen cleanly', async () => {
    await smokeMount(
      <CropDoctorScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts MandiPricesScreen cleanly', async () => {
    await smokeMount(
      <MandiPricesScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts CommunityAlertScreen cleanly', async () => {
    await smokeMount(
      <CommunityAlertScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts CommunityLessonsScreen cleanly', async () => {
    await smokeMount(
      <CommunityLessonsScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts BuyerConnectScreen cleanly', async () => {
    await smokeMount(
      <BuyerConnectScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts SoilAnalysisScreen cleanly', async () => {
    await smokeMount(
      <SoilAnalysisScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts GovtSchemesScreen cleanly', async () => {
    await smokeMount(
      <GovtSchemesScreen selectedLanguage="English" onBack={jest.fn()} />,
    );
  });

  it('mounts AppNavigator cleanly', async () => {
    await smokeMount(
      <AppNavigator selectedLanguage="English" onLogout={jest.fn()} />,
    );
  });
});
