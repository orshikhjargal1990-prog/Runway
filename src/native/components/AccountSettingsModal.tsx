import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { changeAccountPassword, deleteMyAccount, updateProfileName } from '../../lib/runboostApi';
import { LegalModal } from './LegalModal';
import type { LegalDocKey } from '../legal';
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '../../lib/authErrors';

const NAME_MIN = 2;
const NAME_MAX = 40;
const PASSWORD_MIN = 6;

type Props = {
  visible: boolean;
  userId: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
  avatarSaving?: boolean;
  isDemo?: boolean;
  onClose: () => void;
  onChangeAvatar: () => void;
  onNameChanged: (name: string) => void;
  onLogout: () => void;
};

type Status = { kind: 'success' | 'error'; text: string } | null;

function errorText(error: unknown) {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE;
  return error instanceof Error ? error.message : 'Алдаа гарлаа. Дахин оролдоно уу.';
}

function toHandle(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, '.');
}

function PasswordField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputRow}>
        <Ionicons name="lock-closed-outline" style={styles.inputIcon} />
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#6F8289"
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Нууц үг нуух' : 'Нууц үг харах'}
          hitSlop={10}
          onPress={() => setVisible(current => !current)}
        >
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} style={styles.inputIcon} />
        </Pressable>
      </View>
    </View>
  );
}

function Rule({ ok, text }: { ok: boolean; text: string }) {
  return (
    <View style={styles.rule}>
      <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} style={[styles.ruleIcon, ok && styles.ruleIconOk]} />
      <Text style={[styles.ruleText, ok && styles.ruleTextOk]}>{text}</Text>
    </View>
  );
}

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;
  const success = status.kind === 'success';
  return (
    <View style={[styles.status, success ? styles.statusSuccess : styles.statusError]}>
      <Ionicons name={success ? 'checkmark-circle' : 'alert-circle'} style={[styles.statusIcon, { color: success ? colors.primary : '#FF8AA0' }]} />
      <Text style={styles.statusText}>{status.text}</Text>
    </View>
  );
}

export function AccountSettingsModal({ visible, userId, name, email, avatarUrl, avatarSaving, isDemo, onClose, onChangeAvatar, onNameChanged, onLogout }: Props) {
  const insets = useSafeAreaInsets();
  const [nameDraft, setNameDraft] = useState(name);
  const [nameSaving, setNameSaving] = useState(false);
  const [nameStatus, setNameStatus] = useState<Status>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<Status>(null);
  const [deleting, setDeleting] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);

  // Reset the form each time the screen opens.
  useEffect(() => {
    if (!visible) return;
    setNameDraft(name);
    setNameStatus(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordStatus(null);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const trimmedName = nameDraft.trim().replace(/\s+/g, ' ');
  const nameChanged = trimmedName !== name.trim();
  const nameValid = trimmedName.length >= NAME_MIN && trimmedName.length <= NAME_MAX;
  const canSaveName = nameChanged && nameValid && !nameSaving && !isDemo;

  const ruleLength = newPassword.length >= PASSWORD_MIN;
  const ruleMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const ruleDifferent = newPassword.length > 0 && newPassword !== currentPassword;
  const canSavePassword = currentPassword.length > 0 && ruleLength && ruleMatch && ruleDifferent && !passwordSaving && !isDemo;

  const saveName = async () => {
    if (!canSaveName) return;
    setNameSaving(true);
    setNameStatus(null);
    try {
      const saved = await updateProfileName(userId, trimmedName);
      onNameChanged(saved);
      setNameDraft(saved);
      setNameStatus({ kind: 'success', text: 'Нэр амжилттай шинэчлэгдлээ.' });
    } catch (error) {
      setNameStatus({ kind: 'error', text: errorText(error) });
    } finally {
      setNameSaving(false);
    }
  };

  const savePassword = async () => {
    if (!canSavePassword) return;
    setPasswordSaving(true);
    setPasswordStatus(null);
    try {
      await changeAccountPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({ kind: 'success', text: 'Нууц үг амжилттай солигдлоо. Дараагийн удаа шинэ нууц үгээрээ нэвтэрнэ үү.' });
    } catch (error) {
      setPasswordStatus({ kind: 'error', text: errorText(error) });
    } finally {
      setPasswordSaving(false);
    }
  };

  const runDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteMyAccount(userId);
      onClose();
      onLogout();
      Alert.alert('Бүртгэл устгагдлаа', 'Таны бүртгэл болон бүх мэдээлэл бүрмөсөн устгагдлаа.');
    } catch (error) {
      Alert.alert('Бүртгэл устгаж чадсангүй', errorText(error));
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteAccount = () => {
    if (isDemo || deleting) return;
    Alert.alert(
      'Бүртгэлээ устгах уу?',
      'Таны бүртгэл, нийтлэл, зураг, коммент, мессеж, гүйлтийн түүх бүрмөсөн устгагдана. Энэ үйлдлийг буцаах боломжгүй.',
      [
        { text: 'Болих', style: 'cancel' },
        {
          text: 'Үргэлжлүүлэх',
          style: 'destructive',
          onPress: () => Alert.alert('Та итгэлтэй байна уу?', 'Устгасан бүртгэлийг сэргээх боломжгүй.', [
            { text: 'Болих', style: 'cancel' },
            { text: 'Бүрмөсөн устгах', style: 'destructive', onPress: () => void runDeleteAccount() }
          ])
        }
      ]
    );
  };

  const confirmLogout = () => {
    Alert.alert('Гарах уу?', 'Та бүртгэлээсээ гарах гэж байна.', [
      { text: 'Болих', style: 'cancel' },
      { text: 'Гарах', style: 'destructive', onPress: () => { onClose(); onLogout(); } }
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <BlurView intensity={58} tint="dark" style={[styles.header, { paddingTop: Math.max(insets.top, 18) + 6 }]}>
          <Pressable accessibilityLabel="Буцах" onPress={onClose} style={styles.headerButton}>
            <Ionicons name="chevron-back" style={styles.headerButtonIcon} />
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>Бүртгэлийн тохиргоо</Text>
            <Text style={styles.headerSubtitle}>Нэр, зураг, нууц үг</Text>
          </View>
          <View style={styles.headerSpacer} />
        </BlurView>

        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {isDemo ? (
              <View style={[styles.status, styles.statusError]}>
                <Ionicons name="information-circle" style={[styles.statusIcon, { color: '#FFD27A' }]} />
                <Text style={styles.statusText}>Демо горимд өөрчлөлт хадгалагдахгүй. Бүртгэлээрээ нэвтэрч орно уу.</Text>
              </View>
            ) : null}

            {/* Account summary */}
            <View style={styles.card}>
              <View style={styles.summaryRow}>
                <Pressable accessibilityLabel="Профайлын зураг солих" disabled={avatarSaving} onPress={onChangeAvatar} style={styles.avatarWrap}>
                  {avatarUrl
                    ? <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                    : <View style={[styles.avatar, styles.avatarFallback]}><Text style={styles.avatarFallbackText}>{name.charAt(0)}</Text></View>}
                  <View style={styles.avatarBadge}>
                    {avatarSaving ? <ActivityIndicator size="small" color="#102014" /> : <Ionicons name="camera" style={styles.avatarBadgeIcon} />}
                  </View>
                </Pressable>
                <View style={styles.flex}>
                  <Text style={styles.summaryName} numberOfLines={1}>{name}</Text>
                  <Text style={styles.summaryHandle} numberOfLines={1}>@{toHandle(name)}</Text>
                  {email ? <Text style={styles.summaryEmail} numberOfLines={1}>{email}</Text> : null}
                </View>
              </View>
              <Text style={styles.hint}>Зураг дээр дарж профайлын зургаа солино уу.</Text>
            </View>

            {/* Name */}
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <View style={styles.cardIcon}><Ionicons name="person-outline" style={styles.cardIconGlyph} /></View>
                <View style={styles.flex}>
                  <Text style={styles.cardTitle}>Нэр солих</Text>
                  <Text style={styles.cardSubtitle}>Бусад гүйгчид таныг энэ нэрээр харна.</Text>
                </View>
              </View>
              <View style={styles.field}>
                <View style={styles.fieldLabelRow}>
                  <Text style={styles.fieldLabel}>Харагдах нэр</Text>
                  <Text style={[styles.counter, trimmedName.length > NAME_MAX && styles.counterError]}>{trimmedName.length}/{NAME_MAX}</Text>
                </View>
                <View style={styles.inputRow}>
                  <Ionicons name="create-outline" style={styles.inputIcon} />
                  <TextInput
                    value={nameDraft}
                    onChangeText={value => { setNameDraft(value); setNameStatus(null); }}
                    placeholder="Жишээ: Бат-Эрдэнэ"
                    placeholderTextColor="#6F8289"
                    maxLength={NAME_MAX + 10}
                    returnKeyType="done"
                    onSubmitEditing={() => void saveName()}
                    style={styles.input}
                  />
                  {nameDraft.length > 0 ? (
                    <Pressable accessibilityLabel="Цэвэрлэх" hitSlop={10} onPress={() => setNameDraft('')}>
                      <Ionicons name="close-circle" style={styles.inputIcon} />
                    </Pressable>
                  ) : null}
                </View>
                {nameChanged && nameValid ? <Text style={styles.preview}>Шинэ хаяг: @{toHandle(trimmedName)}</Text> : null}
                {nameDraft.length > 0 && !nameValid ? <Text style={styles.fieldError}>Нэр {NAME_MIN}–{NAME_MAX} тэмдэгт байх ёстой.</Text> : null}
              </View>
              <StatusLine status={nameStatus} />
              <Pressable disabled={!canSaveName} onPress={() => void saveName()} style={[styles.primaryButton, !canSaveName && styles.buttonDisabled]}>
                {nameSaving ? <ActivityIndicator color="#102014" /> : <Text style={styles.primaryButtonText}>Нэр хадгалах</Text>}
              </Pressable>
            </View>

            {/* Password */}
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <View style={styles.cardIcon}><Ionicons name="key-outline" style={styles.cardIconGlyph} /></View>
                <View style={styles.flex}>
                  <Text style={styles.cardTitle}>Нууц үг солих</Text>
                  <Text style={styles.cardSubtitle}>Аюулгүй байдлын үүднээс одоогийн нууц үгээ эхлээд оруулна.</Text>
                </View>
              </View>
              <PasswordField label="Одоогийн нууц үг" value={currentPassword} onChange={value => { setCurrentPassword(value); setPasswordStatus(null); }} placeholder="Одоо ашиглаж буй нууц үг" />
              <PasswordField label="Шинэ нууц үг" value={newPassword} onChange={value => { setNewPassword(value); setPasswordStatus(null); }} placeholder={`Хамгийн багадаа ${PASSWORD_MIN} тэмдэгт`} />
              <PasswordField label="Шинэ нууц үг давтах" value={confirmPassword} onChange={value => { setConfirmPassword(value); setPasswordStatus(null); }} placeholder="Шинэ нууц үгээ дахин оруулна уу" />
              <View style={styles.rules}>
                <Rule ok={ruleLength} text={`Хамгийн багадаа ${PASSWORD_MIN} тэмдэгт`} />
                <Rule ok={ruleMatch} text="Хоёр шинэ нууц үг таарч байна" />
                <Rule ok={ruleDifferent} text="Одоогийн нууц үгээс өөр" />
              </View>
              <StatusLine status={passwordStatus} />
              <Pressable disabled={!canSavePassword} onPress={() => void savePassword()} style={[styles.primaryButton, !canSavePassword && styles.buttonDisabled]}>
                {passwordSaving ? <ActivityIndicator color="#102014" /> : <Text style={styles.primaryButtonText}>Нууц үг солих</Text>}
              </Pressable>
            </View>

            {/* Legal */}
            <View style={styles.card}>
              <Pressable onPress={() => setLegalDoc('privacy')} style={styles.linkRow}>
                <Ionicons name="shield-checkmark-outline" style={styles.inputIcon} />
                <Text style={styles.linkText}>Нууцлалын бодлого</Text>
                <Ionicons name="chevron-forward" style={styles.inputIcon} />
              </Pressable>
              <Pressable onPress={() => setLegalDoc('terms')} style={styles.linkRow}>
                <Ionicons name="document-text-outline" style={styles.inputIcon} />
                <Text style={styles.linkText}>Үйлчилгээний нөхцөл</Text>
                <Ionicons name="chevron-forward" style={styles.inputIcon} />
              </Pressable>
            </View>

            {/* Logout */}
            <Pressable onPress={confirmLogout} style={styles.logoutButton}>
              <Ionicons name="log-out-outline" style={styles.logoutIcon} />
              <Text style={styles.logoutText}>Бүртгэлээс гарах</Text>
            </Pressable>

            {/* Delete account */}
            <View style={styles.dangerCard}>
              <Text style={styles.cardTitle}>Бүртгэл устгах</Text>
              <Text style={styles.cardSubtitle}>Бүртгэл болон түүнтэй холбоотой бүх мэдээлэл бүрмөсөн устгагдана.</Text>
              <Pressable disabled={isDemo || deleting} onPress={confirmDeleteAccount} style={[styles.deleteButton, (isDemo || deleting) && styles.buttonDisabled]}>
                {deleting ? <ActivityIndicator color="#FFFFFF" /> : (
                  <>
                    <Ionicons name="trash-outline" style={styles.deleteIcon} />
                    <Text style={styles.deleteText}>Бүртгэлээ устгах</Text>
                  </>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
        <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#061016' },
  flex: { flex: 1, minWidth: 0 },
  header: { minHeight: 76, paddingTop: 18, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(18,31,39,0.42)' },
  headerButton: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  headerButtonIcon: { color: '#FFFFFF', fontSize: 26 },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'center' },
  headerSubtitle: { color: '#8FA2A9', fontSize: 10, fontWeight: '700', textAlign: 'center', marginTop: 2 },
  headerSpacer: { width: 42 },
  content: { padding: 16, paddingBottom: 48, gap: 14 },
  card: { borderRadius: 22, padding: 16, gap: 12, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarWrap: { width: 68, height: 68 },
  avatar: { width: 68, height: 68, borderRadius: 34 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(182,255,46,0.2)' },
  avatarFallbackText: { color: colors.accent, fontSize: 26, fontWeight: '900' },
  avatarBadge: { position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, borderWidth: 2, borderColor: '#061016' },
  avatarBadgeIcon: { color: '#102014', fontSize: 13 },
  summaryName: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  summaryHandle: { color: '#AFC1C8', fontSize: 12, fontWeight: '700', marginTop: 3 },
  summaryEmail: { color: '#7E9198', fontSize: 11, fontWeight: '600', marginTop: 3 },
  hint: { color: '#7E9198', fontSize: 11, fontWeight: '600' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(182,255,46,0.14)' },
  cardIconGlyph: { color: colors.accent, fontSize: 19 },
  cardTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  cardSubtitle: { color: '#8FA2A9', fontSize: 11, fontWeight: '600', marginTop: 2 },
  field: { gap: 6 },
  fieldLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fieldLabel: { color: '#C9D6DA', fontSize: 12, fontWeight: '800' },
  counter: { color: '#6F8289', fontSize: 11, fontWeight: '700' },
  counterError: { color: '#FF8AA0' },
  inputRow: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  inputIcon: { color: '#8FA2A9', fontSize: 18 },
  input: { flex: 1, color: '#FFFFFF', fontSize: 14, fontWeight: '700', paddingVertical: 0 },
  preview: { color: colors.accent, fontSize: 11, fontWeight: '700' },
  fieldError: { color: '#FF8AA0', fontSize: 11, fontWeight: '700' },
  rules: { gap: 6, paddingTop: 2 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleIcon: { color: '#5D6F75', fontSize: 15 },
  ruleIconOk: { color: colors.primary },
  ruleText: { color: '#7E9198', fontSize: 12, fontWeight: '600' },
  ruleTextOk: { color: '#DDF7E6' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 10, borderWidth: 1 },
  statusSuccess: { backgroundColor: 'rgba(57,255,136,0.1)', borderColor: 'rgba(57,255,136,0.3)' },
  statusError: { backgroundColor: 'rgba(255,73,108,0.1)', borderColor: 'rgba(255,73,108,0.3)' },
  statusIcon: { fontSize: 18 },
  statusText: { flex: 1, color: '#E6EEF0', fontSize: 12, fontWeight: '600' },
  primaryButton: { height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  primaryButtonText: { color: '#102014', fontSize: 14, fontWeight: '900' },
  buttonDisabled: { opacity: 0.35 },
  logoutButton: { height: 50, flexDirection: 'row', gap: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,73,108,0.12)', borderWidth: 1, borderColor: 'rgba(255,73,108,0.32)' },
  logoutIcon: { color: '#FF8AA0', fontSize: 19 },
  logoutText: { color: '#FF8AA0', fontSize: 14, fontWeight: '900' },
  linkRow: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkText: { flex: 1, color: '#E6EEF0', fontSize: 14, fontWeight: '800' },
  dangerCard: { borderRadius: 22, padding: 16, gap: 10, backgroundColor: 'rgba(255,73,108,0.06)', borderWidth: 1, borderColor: 'rgba(255,73,108,0.24)' },
  deleteButton: { height: 48, flexDirection: 'row', gap: 8, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#D9344F' },
  deleteIcon: { color: '#FFFFFF', fontSize: 18 },
  deleteText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' }
});
