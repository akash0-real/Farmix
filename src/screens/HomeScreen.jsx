import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Tts from 'react-native-tts';
import {
  getCommunityAlerts,
  subscribeToCommunityAlerts,
} from '../services/alertService';
import { fetchWeatherByLocation } from '../services/weatherService';
import { useUser } from '../context/UserContext';
import { t } from '../languages/uiText';
import { getTtsCode } from '../languages/languageConfig';
import {
  destroyVoiceSession,
  parseVoiceCommand,
  startVoiceSession,
  stopVoiceSession,
} from '../services/voiceAssistantService';
import {
  getCurrentBadge,
  getNextBadge,
  getRewards,
} from '../services/rewardsService';
import { minimal } from '../theme/theme';

export default function HomeScreen({
  selectedLanguage,
  onCropDoctor,
  onMandi,
  onAlerts,
  onCommunityLessons,
  onBuyerConnect,
  onSoilAnalysis,
  onGovtSchemes,
  onLogout,
}) {
  const { user } = useUser();
  const [latestAlert, setLatestAlert] = useState(() => getCommunityAlerts()[0]);
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [isCommandListening, setIsCommandListening] = useState(false);
  const [lastVoiceText, setLastVoiceText] = useState('');
  const [lastVoiceActionKey, setLastVoiceActionKey] = useState('');
  const [rewards, setRewards] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const lastSpokenAlertIdRef = useRef(null);

  useEffect(() => {
    const unsubscribe = subscribeToCommunityAlerts(alerts => {
      setLatestAlert(alerts[0] || null);
    });
    return () => {
      unsubscribe();
      destroyVoiceSession();
      Tts.stop();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadRewards = async () => {
      const data = await getRewards();
      if (isMounted) {
        setRewards(data);
      }
    };
    loadRewards();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadWeather = async () => {
      if (!user.state && !user.district && !user.village) {
        if (isMounted) {
          setWeather(null);
        }
        return;
      }

      setWeatherLoading(true);
      try {
        const weatherData = await fetchWeatherByLocation({
          village: user.village,
          district: user.district,
          state: user.state,
        });

        if (isMounted) {
          setWeather(weatherData);
        }
      } catch (error) {
        if (isMounted) {
          setWeather(null);
        }
      } finally {
        if (isMounted) {
          setWeatherLoading(false);
        }
      }
    };

    loadWeather();

    return () => {
      isMounted = false;
    };
  }, [user.village, user.district, user.state]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t(selectedLanguage, 'goodMorning');
    if (hour < 17) return t(selectedLanguage, 'goodAfternoon');
    return t(selectedLanguage, 'goodEvening');
  };

  const statsData = useMemo(
    () => [
      {
        label: t(selectedLanguage, 'totalArea'),
        value: user.farmSize || '0',
        unit: t(selectedLanguage, 'acres'),
      },
      {
        label: t(selectedLanguage, 'farmType'),
        value: user.farmType
          ? t(selectedLanguage, user.farmType)
          : t(selectedLanguage, 'notAvailable'),
        unit: '',
      },
      {
        label: t(selectedLanguage, 'crops'),
        value: user.crops?.length || 0,
        unit: t(selectedLanguage, 'types'),
      },
    ],
    [user, selectedLanguage],
  );

  const voiceStatus =
    latestAlert?.severity === 'high'
      ? t(selectedLanguage, 'statusRed')
      : latestAlert?.severity === 'moderate'
      ? t(selectedLanguage, 'statusYellow')
      : t(selectedLanguage, 'statusGreen');

  const voiceStatusColor =
    latestAlert?.severity === 'high'
      ? minimal.danger
      : latestAlert?.severity === 'moderate'
      ? minimal.warning
      : minimal.accent;

  const currentBadge = rewards
    ? getCurrentBadge(Number(rewards.points || 0))
    : null;
  const nextBadge = rewards ? getNextBadge(Number(rewards.points || 0)) : null;

  const badgeProgressPct = useMemo(() => {
    if (!rewards || !nextBadge) return 100;
    const currentPoints = Number(rewards.points || 0);
    const startMin = Number(currentBadge?.min || 0);
    const targetMin = Number(
      nextBadge?.badge?.min ?? currentPoints + Number(nextBadge.pointsNeeded || 0),
    );
    if (targetMin <= startMin) return 100;
    const raw = Math.round(((currentPoints - startMin) / (targetMin - startMin)) * 100);
    return Math.min(100, Math.max(4, raw));
  }, [rewards, currentBadge, nextBadge]);

  const badgeTitle = currentBadge
    ? selectedLanguage === 'Hindi'
      ? currentBadge.nameHi || currentBadge.name
      : currentBadge.name
    : 'Beginner';

  const isDistrictWatch = Boolean(
    latestAlert &&
      String(latestAlert.severity).toLowerCase() === 'high' &&
      Number(latestAlert.reportCount || 1) >= 5,
  );

  useEffect(() => {
    if (!isDistrictWatch || !latestAlert?.id) {
      return;
    }

    if (lastSpokenAlertIdRef.current === latestAlert.id) {
      return;
    }

    lastSpokenAlertIdRef.current = latestAlert.id;
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();
    Tts.speak(
      `${t(selectedLanguage, 'districtWatchTitle')}. ${t(
        selectedLanguage,
        'districtWatchMessage',
        {
          location: latestAlert.locationName || t(selectedLanguage, 'yourArea'),
        },
      )}`,
    );
  }, [isDistrictWatch, latestAlert, selectedLanguage]);

  const handleVoicePlay = () => {
    const ttsCode = getTtsCode(selectedLanguage);
    Tts.setDefaultLanguage(ttsCode);
    Tts.stop();

    const speech = [
      `${t(selectedLanguage, 'farmStatusIs')} ${voiceStatus}.`,
      latestAlert?.message || '',
      weather
        ? `${t(selectedLanguage, 'weatherNow')}: ${Math.round(
            Number(weather.temperatureC),
          )} degree. ${t(selectedLanguage, weather.conditionKey)}.`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    Tts.speak(speech);
  };

  const handleAskAiVoiceCommand = async () => {
    try {
      await startVoiceSession({
        locale: getTtsCode(selectedLanguage),
        autoStopMs: 6000,
        onStart: () => {
          setIsCommandListening(true);
        },
        onEnd: () => {
          setIsCommandListening(false);
        },
        onResults: transcript => {
          setLastVoiceText(transcript);
          const command = parseVoiceCommand(transcript);

          if (command === 'cropDoctor') {
            setLastVoiceActionKey('voiceActionScan');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionScan'));
            onCropDoctor?.();
            return;
          }
          if (command === 'soilAnalysis') {
            setLastVoiceActionKey('voiceActionSoil');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionSoil'));
            onSoilAnalysis?.();
            return;
          }
          if (command === 'mandi') {
            setLastVoiceActionKey('voiceActionMandi');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionMandi'));
            onMandi?.();
            return;
          }
          if (command === 'buyerConnect') {
            setLastVoiceActionKey('voiceActionBuyer');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionBuyer'));
            onBuyerConnect?.();
            return;
          }
          if (command === 'communityLessons') {
            setLastVoiceActionKey('voiceActionLessons');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionLessons'));
            onCommunityLessons?.();
            return;
          }
          if (command === 'alerts') {
            setLastVoiceActionKey('voiceActionAlerts');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionAlerts'));
            onAlerts?.();
            return;
          }
          if (command === 'weather') {
            setLastVoiceActionKey('voiceActionWeather');
            handleVoicePlay();
            return;
          }
          if (command === 'govtSchemes') {
            setLastVoiceActionKey('voiceActionSchemes');
            Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
            Tts.stop();
            Tts.speak(t(selectedLanguage, 'voiceActionSchemes'));
            onGovtSchemes?.();
            return;
          }

          setLastVoiceActionKey('voiceCommandNotUnderstood');
          Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
          Tts.stop();
          Tts.speak(t(selectedLanguage, 'voiceCommandNotUnderstood'));
        },
        onError: () => {
          setIsCommandListening(false);
          setLastVoiceActionKey('voiceInputFailedMessage');
          Tts.setDefaultLanguage(getTtsCode(selectedLanguage));
          Tts.stop();
          Tts.speak(t(selectedLanguage, 'voiceInputFailedMessage'));
        },
      });
    } catch (error) {
      setIsCommandListening(false);
      const message = error?.message ? String(error.message) : '';
      if (
        message.includes('VOICE_NATIVE_MISSING') ||
        message.includes('VOICE_ENGINE_UNAVAILABLE')
      ) {
        Alert.alert(
          t(selectedLanguage, 'voiceInputFailedTitle'),
          t(selectedLanguage, 'voiceBuildNotAvailable'),
        );
        return;
      }
      handleVoicePlay();
    }
  };

  const locationSummary = [user.village, user.district, user.state]
    .filter(Boolean)
    .join(', ');

  const cropsSummary =
    Array.isArray(user.crops) && user.crops.length > 0
      ? user.crops.map(cropId => t(selectedLanguage, cropId)).join(', ')
      : t(selectedLanguage, 'notAvailable');

  const dashboardModules = [
    {
      key: 'cropDoctor',
      title: t(selectedLanguage, 'cropDoctor'),
      subtitle: t(selectedLanguage, 'aiDiseaseDetection'),
      accent: minimal.accent,
      onPress: onCropDoctor,
    },
    {
      key: 'mandi',
      title: t(selectedLanguage, 'mandiPrices'),
      subtitle: t(selectedLanguage, 'liveMarketRates'),
      accent: minimal.warning,
      onPress: onMandi,
    },
    {
      key: 'buyerConnect',
      title: t(selectedLanguage, 'sellerConnection'),
      subtitle: t(selectedLanguage, 'sellerConnectionSubtitle'),
      accent: minimal.earth,
      onPress: onBuyerConnect,
    },
    {
      key: 'alerts',
      title: t(selectedLanguage, 'alertCenter'),
      subtitle: t(selectedLanguage, 'communityWarnings'),
      accent: minimal.danger,
      onPress: onAlerts,
    },
    {
      key: 'lessons',
      title: t(selectedLanguage, 'communityLessons'),
      subtitle: t(selectedLanguage, 'communityLessonsSubtitle'),
      accent: minimal.info,
      onPress: onCommunityLessons,
    },
    {
      key: 'soil',
      title: t(selectedLanguage, 'soilAnalysis'),
      subtitle: t(selectedLanguage, 'soilAnalysisSubtitle'),
      accent: minimal.earth,
      onPress: onSoilAnalysis,
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Bar */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.headerName}>
              {user.name || t(selectedLanguage, 'farmerDefaultName')}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={onAlerts}
              activeOpacity={0.8}
            >
              {isDistrictWatch ? <View style={styles.headerAlertDot} /> : null}
              <Text style={styles.headerActionText}>
                {t(selectedLanguage, 'alertCenter')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Farm Summary Card */}
        <View style={styles.summaryCard}>
          {statsData.map((stat, i) => (
            <View
              key={stat.label}
              style={[
                styles.summaryCol,
                i < statsData.length - 1 && styles.summaryColDivider,
              ]}
            >
              <Text style={styles.summaryLabel}>{stat.label}</Text>
              <Text style={styles.summaryValue} numberOfLines={1}>
                {stat.value}
              </Text>
              {stat.unit ? (
                <Text style={styles.summaryUnit}>{stat.unit}</Text>
              ) : null}
            </View>
          ))}
        </View>

        {/* Weather Card */}
        <View style={styles.weatherCard}>
          <View style={styles.weatherHeaderRow}>
            <View style={styles.weatherLocationBox}>
              <Text style={styles.weatherEyebrow}>
                {t(selectedLanguage, 'weatherNow')}
              </Text>
              <Text style={styles.weatherLocation}>
                {weather?.locationName ||
                  `${
                    user.district ||
                    user.state ||
                    t(selectedLanguage, 'yourArea')
                  }`}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.listenButton}
              onPress={handleVoicePlay}
              activeOpacity={0.8}
            >
              <Text style={styles.listenButtonText}>
                {t(selectedLanguage, 'tapToHear')}
              </Text>
            </TouchableOpacity>
          </View>

          {weatherLoading ? (
            <Text style={styles.weatherLoadingText}>
              {t(selectedLanguage, 'loadingWeather')}
            </Text>
          ) : weather ? (
            <>
              <View style={styles.weatherMainRow}>
                <Text style={styles.weatherTemp}>
                  {Math.round(Number(weather.temperatureC))}°
                </Text>
                <View style={styles.weatherConditionBox}>
                  <Text style={styles.weatherCondition}>
                    {t(selectedLanguage, weather.conditionKey)}
                  </Text>
                  <Text style={styles.weatherFeelsLike}>
                    {t(selectedLanguage, 'feelsLike')}:{' '}
                    {Math.round(Number(weather.feelsLikeC))}°C
                  </Text>
                </View>
              </View>

              <View style={styles.weatherMetricsRow}>
                <View style={styles.weatherMetric}>
                  <Text style={styles.metricLabel}>
                    {t(selectedLanguage, 'humidity')}
                  </Text>
                  <Text style={styles.metricValue}>
                    {Math.round(Number(weather.humidity))}%
                  </Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.weatherMetric}>
                  <Text style={styles.metricLabel}>
                    {t(selectedLanguage, 'wind')}
                  </Text>
                  <Text style={styles.metricValue}>
                    {Math.round(Number(weather.windKmh))} km/h
                  </Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.weatherMetric}>
                  <Text style={styles.metricLabel}>STATUS</Text>
                  <Text
                    style={[styles.metricValue, { color: voiceStatusColor }]}
                  >
                    {voiceStatus}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.weatherLoadingText}>
              {t(selectedLanguage, 'weatherUnavailable')}
            </Text>
          )}
        </View>

        {/* Critical District Watch Banner (if active) */}
        {isDistrictWatch && latestAlert ? (
          <View style={styles.districtWatchCard}>
            <View style={styles.watchHeader}>
              <View style={styles.watchDot} />
              <Text style={styles.watchHeading}>
                {t(selectedLanguage, 'districtWatchTitle')}
              </Text>
            </View>
            <Text style={styles.watchBody}>
              {t(selectedLanguage, 'districtWatchMessage', {
                location:
                  latestAlert.locationName || t(selectedLanguage, 'yourArea'),
              })}
            </Text>
            <TouchableOpacity
              style={styles.watchActionBtn}
              onPress={onAlerts}
              activeOpacity={0.85}
            >
              <Text style={styles.watchActionText}>
                {t(selectedLanguage, 'districtWatchAction')} →
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Live Voice Feed Banner */}
        {lastVoiceText ? (
          <View style={styles.voiceTranscriptCard}>
            <View style={styles.voiceTranscriptHeader}>
              <Text style={styles.voiceHeardBadge}>
                {t(selectedLanguage, 'voiceHeard')}
              </Text>
              {lastVoiceActionKey ? (
                <Text style={styles.voiceActionChip}>
                  ✓ {t(selectedLanguage, lastVoiceActionKey)}
                </Text>
              ) : null}
            </View>
            <Text style={styles.voiceTranscriptText}>"{lastVoiceText}"</Text>
          </View>
        ) : null}

        {/* Section: Farm Dashboard */}
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionTitle}>
            {t(selectedLanguage, 'farmDashboard')}
          </Text>
          <Text style={styles.sectionSubtitle}>
            {t(selectedLanguage, 'monitorFarm')}
          </Text>
        </View>

        {/* 2-Column Dashboard Grid */}
        <View style={styles.dashboardGrid}>
          {dashboardModules.map(item => (
            <TouchableOpacity
              key={item.key}
              style={styles.gridCard}
              onPress={item.onPress}
              activeOpacity={0.85}
            >
              <View style={styles.gridCardTop}>
                <View
                  style={[styles.cardAccentBar, { backgroundColor: item.accent }]}
                />
                <Text style={styles.gridCardTitle}>{item.title}</Text>
                <Text style={styles.gridCardSub} numberOfLines={2}>
                  {item.subtitle}
                </Text>
              </View>
              <View style={styles.gridCardFooter}>
                <Text style={[styles.gridCardArrow, { color: item.accent }]}>
                  →
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Full-Width Govt Schemes Card */}
        <TouchableOpacity
          style={styles.schemesFullCard}
          onPress={onGovtSchemes}
          activeOpacity={0.88}
        >
          <View style={styles.schemesAccentBar} />
          <View style={styles.schemesContent}>
            <Text style={styles.schemesEyebrow}>CENTRAL & STATE</Text>
            <Text style={styles.schemesTitle}>
              {t(selectedLanguage, 'govtSchemes')}
            </Text>
            <Text style={styles.schemesSubtitle}>
              {t(selectedLanguage, 'govtSchemesSubtitle')}
            </Text>
          </View>
          <Text style={styles.schemesArrow}>→</Text>
        </TouchableOpacity>

        {/* Farmer Impact & Rewards */}
        {rewards ? (
          <View style={styles.impactCard}>
            <View style={styles.impactTopRow}>
              <View>
                <Text style={styles.impactTitle}>
                  {t(selectedLanguage, 'myImpact')}
                </Text>
                <Text style={styles.impactBadgeText}>{badgeTitle}</Text>
              </View>
              <View style={styles.pointsBox}>
                <Text style={styles.pointsNumber}>{rewards.points || 0}</Text>
                <Text style={styles.pointsLabel}>PTS</Text>
              </View>
            </View>

            <View style={styles.impactStatsRow}>
              <View style={styles.impactStat}>
                <Text style={styles.impactStatValue}>
                  {rewards.lessonsPosted || 0}
                </Text>
                <Text style={styles.impactStatLabel}>
                  {t(selectedLanguage, 'lessonsPosted')}
                </Text>
              </View>
              <View style={styles.impactDivider} />
              <View style={styles.impactStat}>
                <Text style={styles.impactStatValue}>
                  {rewards.helpfulReceived || 0}
                </Text>
                <Text style={styles.impactStatLabel}>
                  {t(selectedLanguage, 'helpfulReceived')}
                </Text>
              </View>
              <View style={styles.impactDivider} />
              <View style={styles.impactStat}>
                <Text style={styles.impactStatValue}>
                  {rewards.verifiedOutcomes || 0}
                </Text>
                <Text style={styles.impactStatLabel}>
                  {t(selectedLanguage, 'verifiedOutcomes')}
                </Text>
              </View>
            </View>

            {nextBadge ? (
              <View style={styles.progressWrap}>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${badgeProgressPct}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressHint}>
                  {t(selectedLanguage, 'nextBadgeIn', {
                    points: nextBadge.pointsNeeded,
                  })}
                </Text>
              </View>
            ) : (
              <Text style={styles.progressHint}>
                {t(selectedLanguage, 'maxBadgeReached')}
              </Text>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Navigation Dock */}
      <View style={styles.bottomDock}>
        <TouchableOpacity style={styles.dockTab} activeOpacity={0.8}>
          <Text style={styles.dockLabelActive}>
            {t(selectedLanguage, 'home')}
          </Text>
          <View style={styles.dockActiveLine} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dockTab}
          onPress={onCropDoctor}
          activeOpacity={0.8}
        >
          <Text style={styles.dockLabel}>{t(selectedLanguage, 'farm')}</Text>
        </TouchableOpacity>

        <View style={styles.voiceDockSlot}>
          <TouchableOpacity
            style={[
              styles.voiceDockBtn,
              isCommandListening && styles.voiceDockBtnListening,
            ]}
            onPress={handleAskAiVoiceCommand}
            onLongPress={handleVoicePlay}
            activeOpacity={0.9}
          >
            <Text style={styles.voiceDockBtnText}>
              {isCommandListening
                ? t(selectedLanguage, 'voiceListeningNow')
                : t(selectedLanguage, 'askAi')}
            </Text>
          </TouchableOpacity>
          {isCommandListening ? (
            <TouchableOpacity
              style={styles.stopBtn}
              onPress={stopVoiceSession}
              activeOpacity={0.85}
            >
              <Text style={styles.stopBtnText}>
                {t(selectedLanguage, 'voiceStopListening')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.dockTab}
          onPress={onMandi}
          activeOpacity={0.8}
        >
          <Text style={styles.dockLabel}>{t(selectedLanguage, 'market')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dockTab}
          onPress={() => setShowProfileModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.dockLabel}>{t(selectedLanguage, 'profile')}</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showProfileModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowProfileModal(false)}
          />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {user.name || t(selectedLanguage, 'farmerDefaultName')}
            </Text>
            <Text style={styles.modalSubtitle}>
              {user.phoneNumber || selectedLanguage || 'English'}
            </Text>

            <View style={styles.profileDetailsCard}>
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>
                  {t(selectedLanguage, 'locationTitle')}
                </Text>
                <Text style={styles.profileRowValue}>
                  {locationSummary || t(selectedLanguage, 'notAvailable')}
                </Text>
              </View>
              <View style={styles.profileDivider} />
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>
                  {t(selectedLanguage, 'totalArea')}
                </Text>
                <Text style={styles.profileRowValue}>
                  {user.farmSize || '0'} {t(selectedLanguage, 'acres')} ·{' '}
                  {user.farmType
                    ? t(selectedLanguage, user.farmType)
                    : t(selectedLanguage, 'notAvailable')}
                </Text>
              </View>
              <View style={styles.profileDivider} />
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>
                  {t(selectedLanguage, 'crops')}
                </Text>
                <Text style={styles.profileRowValue}>{cropsSummary}</Text>
              </View>
              <View style={styles.profileDivider} />
              <View style={styles.profileRow}>
                <Text style={styles.profileRowLabel}>
                  {t(selectedLanguage, 'selectLanguageTitle')}
                </Text>
                <Text style={styles.profileRowValue}>
                  {selectedLanguage || 'English'}
                </Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.signOutButton,
                pressed && styles.modalBtnPressed,
              ]}
              onPress={() => {
                setShowProfileModal(false);
                onLogout?.();
              }}
            >
              <Text style={styles.signOutButtonText}>Sign Out</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.modalCloseButton,
                pressed && styles.modalBtnPressed,
              ]}
              onPress={() => setShowProfileModal(false)}
            >
              <Text style={styles.modalCloseText}>
                {t(selectedLanguage, 'close')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: minimal.bg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 112,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  greeting: {
    fontSize: 11,
    color: minimal.inkTertiary,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  headerName: {
    fontSize: 26,
    color: minimal.ink,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  headerAlertDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: minimal.danger,
  },
  headerActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.ink,
  },

  // Farm Summary Card
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingVertical: 14,
    marginBottom: 16,
  },
  summaryCol: {
    flex: 1,
    paddingHorizontal: 14,
  },
  summaryColDivider: {
    borderRightWidth: 1,
    borderRightColor: minimal.surfaceMuted,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkTertiary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 17,
    fontWeight: '800',
    color: minimal.ink,
  },
  summaryUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: minimal.inkSecondary,
    marginTop: 1,
  },

  // Weather Card
  weatherCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 18,
    marginBottom: 16,
  },
  weatherHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  weatherLocationBox: {
    flex: 1,
    paddingRight: 12,
  },
  weatherEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkTertiary,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  weatherLocation: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
  },
  listenButton: {
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  listenButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.ink,
  },
  weatherLoadingText: {
    color: minimal.inkSecondary,
    fontSize: 13,
    paddingVertical: 10,
  },
  weatherMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  weatherTemp: {
    fontSize: 42,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -1.2,
    lineHeight: 46,
  },
  weatherConditionBox: {
    flex: 1,
  },
  weatherCondition: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
  },
  weatherFeelsLike: {
    fontSize: 13,
    color: minimal.inkSecondary,
    marginTop: 2,
  },
  weatherMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  weatherMetric: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkTertiary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    color: minimal.ink,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 22,
    backgroundColor: minimal.border,
  },

  // District Watch Banner
  districtWatchCard: {
    backgroundColor: minimal.dangerSoft,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.danger,
    padding: 16,
    marginBottom: 16,
  },
  watchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  watchDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: minimal.danger,
  },
  watchHeading: {
    color: minimal.danger,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  watchBody: {
    color: minimal.ink,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  watchActionBtn: {
    backgroundColor: minimal.danger,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    alignSelf: 'flex-start',
  },
  watchActionText: {
    color: minimal.accentInk,
    fontSize: 12,
    fontWeight: '700',
  },

  // Voice Transcript Banner
  voiceTranscriptCard: {
    backgroundColor: minimal.surfaceMuted,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 14,
    marginBottom: 16,
  },
  voiceTranscriptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  voiceHeardBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.inkSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  voiceActionChip: {
    fontSize: 11,
    fontWeight: '700',
    color: minimal.accent,
  },
  voiceTranscriptText: {
    fontSize: 14,
    fontWeight: '600',
    color: minimal.ink,
  },

  // Dashboard Section
  sectionTitleRow: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: minimal.ink,
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: minimal.inkSecondary,
    marginTop: 2,
  },

  // 2-Column Dashboard Grid
  dashboardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  gridCard: {
    width: '48.2%',
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    minHeight: 136,
    justifyContent: 'space-between',
  },
  gridCardTop: {
    marginBottom: 8,
  },
  cardAccentBar: {
    width: 28,
    height: 3,
    borderRadius: 2,
    marginBottom: 12,
  },
  gridCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
    marginBottom: 4,
  },
  gridCardSub: {
    fontSize: 12,
    lineHeight: 16,
    color: minimal.inkSecondary,
  },
  gridCardFooter: {
    alignItems: 'flex-end',
  },
  gridCardArrow: {
    fontSize: 15,
    fontWeight: '700',
  },

  // Full-Width Govt Schemes Card
  schemesFullCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  schemesAccentBar: {
    width: 3,
    alignSelf: 'stretch',
    borderRadius: 2,
    backgroundColor: minimal.info,
    marginRight: 14,
  },
  schemesContent: {
    flex: 1,
  },
  schemesEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: minimal.info,
    marginBottom: 2,
  },
  schemesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.ink,
  },
  schemesSubtitle: {
    fontSize: 12,
    color: minimal.inkSecondary,
    marginTop: 2,
  },
  schemesArrow: {
    fontSize: 16,
    fontWeight: '700',
    color: minimal.info,
    marginLeft: 12,
  },

  // Impact & Rewards Card
  impactCard: {
    backgroundColor: minimal.surface,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    padding: 18,
    marginBottom: 16,
  },
  impactTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  impactTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: minimal.ink,
  },
  impactBadgeText: {
    fontSize: 12,
    color: minimal.warning,
    fontWeight: '600',
    marginTop: 2,
  },
  pointsBox: {
    backgroundColor: minimal.warningSoft,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  pointsNumber: {
    color: minimal.warning,
    fontSize: 16,
    fontWeight: '800',
  },
  pointsLabel: {
    color: minimal.warning,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  impactStatsRow: {
    flexDirection: 'row',
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingVertical: 10,
    marginBottom: 14,
  },
  impactStat: {
    flex: 1,
    alignItems: 'center',
  },
  impactStatValue: {
    fontSize: 16,
    fontWeight: '800',
    color: minimal.ink,
  },
  impactStatLabel: {
    fontSize: 11,
    color: minimal.inkSecondary,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  impactDivider: {
    width: 1,
    height: 24,
    backgroundColor: minimal.border,
  },
  progressWrap: {
    gap: 6,
  },
  progressBar: {
    height: 3,
    backgroundColor: minimal.surfaceMuted,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: minimal.accent,
    borderRadius: 2,
  },
  progressHint: {
    fontSize: 12,
    color: minimal.inkSecondary,
    textAlign: 'center',
  },

  // Bottom Navigation Dock
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: minimal.surface,
    borderTopWidth: 1,
    borderTopColor: minimal.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 16,
  },
  dockTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  dockLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: minimal.inkSecondary,
  },
  dockLabelActive: {
    fontSize: 12,
    fontWeight: '700',
    color: minimal.accent,
  },
  dockActiveLine: {
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: minimal.accent,
    marginTop: 3,
  },
  voiceDockSlot: {
    alignItems: 'center',
    marginHorizontal: 6,
  },
  voiceDockBtn: {
    backgroundColor: minimal.ink,
    borderRadius: minimal.radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceDockBtnListening: {
    backgroundColor: minimal.danger,
  },
  voiceDockBtnText: {
    color: minimal.accentInk,
    fontSize: 12,
    fontWeight: '700',
  },
  stopBtn: {
    marginTop: 4,
    backgroundColor: minimal.dangerSoft,
    borderRadius: minimal.radii.sm,
    borderCurve: 'continuous',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stopBtnText: {
    color: minimal.danger,
    fontSize: 11,
    fontWeight: '700',
  },

  // Profile Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 24, 21, 0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalSheet: {
    backgroundColor: minimal.surface,
    borderTopLeftRadius: minimal.radii.sheet,
    borderTopRightRadius: minimal.radii.sheet,
    borderCurve: 'continuous',
    padding: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: minimal.ink,
  },
  modalSubtitle: {
    fontSize: 14,
    color: minimal.inkSecondary,
    marginTop: 2,
    marginBottom: 18,
  },
  profileDetailsCard: {
    backgroundColor: minimal.bg,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: minimal.border,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  profileRow: {
    paddingVertical: 12,
  },
  profileRowLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: minimal.inkTertiary,
    marginBottom: 3,
  },
  profileRowValue: {
    fontSize: 14,
    fontWeight: '600',
    color: minimal.ink,
  },
  profileDivider: {
    height: 1,
    backgroundColor: minimal.border,
  },
  signOutButton: {
    height: 50,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    backgroundColor: minimal.dangerSoft,
    borderWidth: 1,
    borderColor: minimal.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  signOutButtonText: {
    color: minimal.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  modalCloseButton: {
    height: 50,
    borderRadius: minimal.radii.lg,
    borderCurve: 'continuous',
    backgroundColor: minimal.surface,
    borderWidth: 1,
    borderColor: minimal.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: minimal.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  modalBtnPressed: {
    opacity: 0.85,
  },
});
