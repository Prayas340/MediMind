import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSlot } from '../components/IconSlot';
import {
  createAccountWithEmail,
  formatFirebaseAuthError,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../services/firebaseConfig';
import { MEDIMIND_COLORS } from '../theme/colors';

const MEDIMIND_LOGO = require('../../assets/logo.png');
const LOGIN_BACKGROUND = require('../../assets/login-bg.jpg');

type AuthMode = 'signin' | 'signup';

export const LoginScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const handleEmailAuth = async () => {
    setAuthError(null);
    setResetNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Enter both your email address and password to continue.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(trimmedEmail, password);
      } else {
        await createAccountWithEmail(trimmedEmail, password);
      }
    } catch (error) {
      setAuthError(formatFirebaseAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setResetNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setAuthError('Enter your email address first to receive a password reset link.');
      return;
    }

    setIsSubmitting(true);
    try {
      await sendPasswordReset(trimmedEmail);
      setResetNotice(
        `Password reset email sent to ${trimmedEmail}. Check your inbox.`
      );
    } catch (error) {
      setAuthError(formatFirebaseAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setResetNotice(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      setAuthError(formatFirebaseAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View
      className="flex-1 bg-[#DAF1DE] relative overflow-hidden"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      {/* Subtle organic botanical backdrop */}
      <Image
        source={LOGIN_BACKGROUND}
        className="absolute inset-0 w-full h-full opacity-25"
        resizeMode="cover"
      />

      {/* Two soft non-neon organic circular shapes behind the glassmorphic card */}
      <View
        pointerEvents="none"
        className="absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#8EB69B]/30"
      />
      <View
        pointerEvents="none"
        className="absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-[#235347]/15"
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="flex-grow justify-center px-5 py-8"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Glassmorphic Login Card */}
          <BlurView
            intensity={45}
            tint="light"
            className="rounded-3xl overflow-hidden border border-[#8EB69B]"
          >
            <View className="bg-[#DAF1DE]/70 p-6 gap-5">
              {/* Header: MediMind App Logo + Editorial Title + Tagline */}
              <View className="items-center gap-2.5">
                <Image
                  source={MEDIMIND_LOGO}
                  style={{ width: 68, height: 68 }}
                  resizeMode="contain"
                  accessibilityLabel="MediMind logo"
                />
                <View className="items-center gap-1">
                  <Text className="font-fraunces-bold text-3xl text-[#235347] tracking-tight">
                    MediMind
                  </Text>
                  <Text className="font-garamond text-base text-[#235347]/85 text-center">
                    Precision Prescription & Routine Care
                  </Text>
                </View>
              </View>

              {/* Sign In / Create Account Mode Toggle Pill */}
              <View className="flex-row p-1 rounded-2xl bg-[#8EB69B]/30 border border-[#8EB69B]/60">
                <Pressable
                  onPress={() => {
                    setMode('signin');
                    setAuthError(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'signin' }}
                  className={`flex-1 py-2.5 rounded-xl items-center ${
                    mode === 'signin' ? 'bg-[#235347]' : 'bg-[#DAF1DE]/0'
                  }`}
                >
                  <Text
                    className={`font-grotesk-bold text-xs ${
                      mode === 'signin' ? 'text-[#DAF1DE]' : 'text-[#235347]'
                    }`}
                  >
                    Sign In
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setMode('signup');
                    setAuthError(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'signup' }}
                  className={`flex-1 py-2.5 rounded-xl items-center ${
                    mode === 'signup' ? 'bg-[#235347]' : 'bg-[#DAF1DE]/0'
                  }`}
                >
                  <Text
                    className={`font-grotesk-bold text-xs ${
                      mode === 'signup' ? 'text-[#DAF1DE]' : 'text-[#235347]'
                    }`}
                  >
                    Create Account
                  </Text>
                </Pressable>
              </View>

              {/* Email & Password Fields */}
              <View className="gap-3">
                <View className="border border-[#8EB69B] bg-[#DAF1DE]/80 rounded-xl px-3.5 py-3 flex-row items-center gap-3">
                  {/* ICON_SLOT: email */}
                  <IconSlot name="email" size="sm" />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email address"
                    placeholderTextColor={`${MEDIMIND_COLORS.pine}80`}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    className="flex-1 font-grotesk text-sm text-[#235347] p-0"
                  />
                </View>

                <View className="border border-[#8EB69B] bg-[#DAF1DE]/80 rounded-xl px-3.5 py-3 flex-row items-center gap-3">
                  {/* ICON_SLOT: lock */}
                  <IconSlot name="lock" size="sm" />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor={`${MEDIMIND_COLORS.pine}80`}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    className="flex-1 font-grotesk text-sm text-[#235347] p-0"
                  />
                </View>

                {mode === 'signin' ? (
                  <Pressable
                    onPress={() => void handleForgotPassword()}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                    className="self-end py-0.5"
                  >
                    <Text className="font-grotesk-medium text-xs text-[#235347]/80">
                      Forgot Password?
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {resetNotice ? (
                <View className="border border-[#8EB69B] bg-[#8EB69B]/25 rounded-xl p-3.5">
                  <Text className="font-garamond text-sm leading-5 text-[#235347]">
                    {resetNotice}
                  </Text>
                </View>
              ) : null}

              {/* Inline Authentication Feedback */}
              {authError ? (
                <View className="border border-[#235347] bg-[#235347] rounded-xl p-3.5">
                  <Text className="font-garamond text-sm leading-5 text-[#DAF1DE]">
                    {authError}
                  </Text>
                </View>
              ) : null}

              {/* Primary Email Submit CTA */}
              <Pressable
                onPress={() => void handleEmailAuth()}
                disabled={isSubmitting}
                accessibilityRole="button"
                className="w-full bg-[#235347] rounded-xl py-3.5 px-5 items-center justify-center"
              >
                <Text className="font-grotesk-bold text-sm text-[#DAF1DE]">
                  {isSubmitting
                    ? 'Authenticating...'
                    : mode === 'signin'
                      ? 'Sign In'
                      : 'Create Account'}
                </Text>
              </Pressable>

              {/* Divider */}
              <View className="flex-row items-center gap-3">
                <View className="flex-1 h-px bg-[#8EB69B]" />
                <Text className="font-grotesk-medium text-xs uppercase tracking-wider text-[#235347]/70">
                  Or
                </Text>
                <View className="flex-1 h-px bg-[#8EB69B]" />
              </View>

              {/* Google Sign-In Outlined Button */}
              <Pressable
                onPress={() => void handleGoogleAuth()}
                disabled={isSubmitting}
                accessibilityRole="button"
                className="w-full border border-[#235347] bg-[#DAF1DE]/85 rounded-xl py-3.5 px-5 flex-row items-center justify-center gap-3"
              >
                {/* ICON_SLOT: google_logo */}
                <IconSlot name="google_logo" size="sm" />
                <Text className="font-grotesk-bold text-sm text-[#235347]">
                  Continue with Google
                </Text>
              </Pressable>
            </View>
          </BlurView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
