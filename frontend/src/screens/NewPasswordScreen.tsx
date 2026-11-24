import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BackBtn, Btn, useTopPad } from '../components/ui';
import { C } from '../theme';

interface NewPasswordScreenProps {
  email?: string;
  onBack: () => void;
  onSubmit: (newPassword: string) => Promise<void> | void;
}

export default function NewPasswordScreen({
  email,
  onBack,
  onSubmit,
}: NewPasswordScreenProps) {
  const top = useTopPad();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isValid = hasMinLength && hasUppercase && hasNumber && passwordsMatch;

  const handleSave = async () => {
    if (!isValid || loading) return;
    setError(null);
    setLoading(true);
    try {
      await onSubmit(password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível redefinir a senha. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.BG }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[s.container, { paddingTop: top + 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.header}>
          <BackBtn onPress={onBack} />
        </View>

        <View style={s.iconBadge}>
          <Ionicons name="lock-closed-outline" size={28} color="#16A34A" />
        </View>

        <Text style={s.title}>Criar nova senha</Text>
        <Text style={s.subtitle}>
          {email
            ? `Defina uma nova senha de acesso para ${email}.`
            : 'Sua nova senha deve ser diferente das senhas utilizadas anteriormente.'}
        </Text>

        <View style={s.fieldGroup}>
          <Text style={s.label}>Nova senha</Text>
          <View style={s.inputWrap}>
            <Ionicons name="key-outline" size={20} color="#64748B" style={s.leftIcon} />
            <TextInput
              style={s.input}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (error) setError(null);
              }}
              placeholder="Digite sua nova senha"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPass}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={10}>
              <Ionicons
                name={showPass ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color="#64748B"
              />
            </Pressable>
          </View>
        </View>

        <View style={s.fieldGroup}>
          <Text style={s.label}>Confirmar nova senha</Text>
          <View style={s.inputWrap}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#64748B" style={s.leftIcon} />
            <TextInput
              style={s.input}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (error) setError(null);
              }}
              placeholder="Repita a nova senha"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showConfirm}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={() => setShowConfirm((v) => !v)} hitSlop={10}>
              <Ionicons
                name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color="#64748B"
              />
            </Pressable>
          </View>
        </View>

        <View style={s.rulesCard}>
          <RuleItem ok={hasMinLength} text="Mínimo de 8 caracteres" />
          <RuleItem ok={hasUppercase} text="Pelo menos uma letra maiúscula" />
          <RuleItem ok={hasNumber} text="Pelo menos um número" />
          <RuleItem ok={passwordsMatch} text="As senhas coincidem" />
        </View>

        {error ? (
          <View style={s.errorBox}>
            <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
            <Text style={s.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={s.footer}>
          {loading ? (
            <View style={s.loadingBtn}>
              <ActivityIndicator color="#FFFFFF" />
            </View>
          ) : (
            <Btn label="Salvar nova senha" onPress={handleSave} disabled={!isValid} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function RuleItem({ ok, text }: { ok: boolean; text: string }) {
  return (
    <View style={s.ruleRow}>
      <Ionicons
        name={ok ? 'checkmark-circle' : 'ellipse-outline'}
        size={18}
        color={ok ? '#16A34A' : '#94A3B8'}
      />
      <Text style={[s.ruleText, ok && s.ruleTextOk]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#475569',
    marginBottom: 24,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
  },
  rulesCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    marginTop: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleText: {
    fontSize: 13,
    color: '#64748B',
  },
  ruleTextOk: {
    color: '#15803D',
    fontWeight: '500',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#DC2626',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 8,
  },
  loadingBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
