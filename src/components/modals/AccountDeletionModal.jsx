import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, Modal, View, StyleSheet, TouchableOpacity,
    ScrollView, Pressable, Linking, Text,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { s } from 'react-native-size-matters';
import AppText from '../texts/AppText';
import { AppColors } from '../../styles/colors';
import { authApi } from '../../api';

const RED = '#DF241B';
const MUTED = '#686C88';
const GREEN = '#079653';

export default function AccountDeletionModal({ visible, onClose }) {
    const [phase, setPhase] = useState('loading');
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [dueAt, setDueAt] = useState(null);
    const mounted = useRef(true);
    const submitting = useRef(false);
    const generation = useRef(0);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const load = async () => {
        const version = ++generation.current;
        setPhase('loading');
        setError('');
        try {
            const response = await authApi.getAccountDeletion();
            if (!mounted.current || version !== generation.current) return;
            setDueAt(response.request?.due_at ?? null);
            setPhase(response.pending ? 'received' : 'confirm');
        } catch {
            if (!mounted.current || version !== generation.current) return;
            setError('Unable to check your request. Please try again.');
            setPhase('error');
        }
    };

    useEffect(() => {
        if (visible) {
            setConfirmed(false);
            setBusy(false);
            void load();
        }
        return () => { generation.current += 1; };
    }, [visible]);

    const close = () => {
        if (!submitting.current) onClose();
    };

    const submit = async () => {
        if (!confirmed || submitting.current) return;
        submitting.current = true;
        setBusy(true);
        setError('');
        try {
            const response = await authApi.requestAccountDeletion();
            if (!response.pending) throw new Error('Request was not recorded.');
            if (mounted.current) {
                setDueAt(response.request?.due_at ?? null);
                setPhase('received');
            }
        } catch {
            if (mounted.current) setError('Unable to submit your request. Please try again.');
        } finally {
            submitting.current = false;
            if (mounted.current) setBusy(false);
        }
    };

    const contactSupport = async () => {
        try {
            await Linking.openURL('mailto:info@property-hero.com.au?subject=Cancel%20account%20deletion%20request');
        } catch {
            setError('Please contact info@property-hero.com.au to cancel your request.');
        }
    };

    const received = phase === 'received';
    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent
               onRequestClose={close}>
            <View style={styles.overlay}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
                    <View style={styles.card} accessibilityViewIsModal>
                        {phase === 'loading' ? (
                            <>
                                <ActivityIndicator size="large" color={AppColors.primary} />
                                <AppText style={styles.message}>Checking your request...</AppText>
                                <TouchableOpacity style={styles.secondaryButton} onPress={close}>
                                    <AppText variant="bold" style={styles.secondaryText}>Cancel</AppText>
                                </TouchableOpacity>
                            </>
                        ) : phase === 'error' ? (
                            <>
                                <AppText variant="bold" style={styles.title}>Unable to load request</AppText>
                                <AppText style={styles.error}>{error}</AppText>
                                <TouchableOpacity style={[styles.button, styles.orange]} onPress={load}>
                                    <AppText variant="bold" style={styles.buttonText}>Try again</AppText>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.secondaryButton} onPress={close}>
                                    <AppText variant="bold" style={styles.secondaryText}>Close</AppText>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <View style={[styles.iconOuter, { backgroundColor: received ? '#E8FBF1' : '#FDF0EF' }]}>
                                    <View style={[styles.iconInner, { backgroundColor: received ? '#CDF7DF' : '#FDE3E1' }]}>
                                        <Feather name={received ? 'check' : 'alert-triangle'} size={s(28)} color={received ? GREEN : RED} />
                                    </View>
                                </View>
                                <AppText variant="bold" style={styles.title}>{received ? 'Request received' : 'Delete your account?'}</AppText>
                                {received ? (
                                    <>
                                        <AppText style={styles.message}>
                                            Your account deletion request has been submitted. We'll process it within <Text style={styles.emphasis}>30 days</Text> of your request and email you once it's done.
                                        </AppText>
                                        {dueAt && <AppText style={styles.support}>Due by {new Date(dueAt).toLocaleDateString('en-AU', {day: 'numeric', month: 'short', year: 'numeric'})}</AppText>}
                                        <AppText style={styles.support}>Changed your mind? Contact <Text accessibilityRole="link" onPress={contactSupport} style={styles.emphasis}>support</Text> before then to cancel.</AppText>
                                        {!!error && <AppText style={styles.error} accessibilityLiveRegion="polite">{error}</AppText>}
                                        <TouchableOpacity style={[styles.button, styles.orange]} onPress={close} accessibilityRole="button">
                                            <AppText variant="bold" style={styles.buttonText}>Done</AppText>
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <>
                                        <AppText style={styles.message}>We'll send your request to our team. Once it's processed, this can't be undone.</AppText>
                                        <View style={styles.list}>
                                            {['Your profile and personal details', 'Account history', 'Notifications and app settings'].map(label => (
                                                <View key={label} style={styles.listRow}>
                                                    <Feather name="x" size={s(17)} color={RED} />
                                                    <AppText style={styles.listText}>{label}</AppText>
                                                </View>
                                            ))}
                                        </View>
                                        <Pressable style={styles.checkRow} onPress={() => setConfirmed(value => !value)} disabled={busy}
                                                   accessibilityRole="checkbox" accessibilityState={{ checked: confirmed, disabled: busy }}>
                                            <View style={[styles.checkbox, confirmed && styles.checkboxChecked]}>
                                                {confirmed && <Feather name="check" size={s(14)} color="#fff" />}
                                            </View>
                                            <AppText style={styles.checkText}>I understand my account and associated data will be permanently deleted, subject to required retention.</AppText>
                                        </Pressable>
                                        {!!error && <AppText style={styles.error} accessibilityLiveRegion="polite">{error}</AppText>}
                                        <TouchableOpacity style={[styles.button, styles.red, (!confirmed || busy) && styles.disabled]}
                                                          disabled={!confirmed || busy} onPress={submit} accessibilityRole="button" accessibilityState={{ disabled: !confirmed || busy }}>
                                            {busy ? <ActivityIndicator color="#fff" /> : <AppText variant="bold" style={styles.buttonText}>Request Deletion</AppText>}
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.secondaryButton} disabled={busy} onPress={close} accessibilityRole="button">
                                            <AppText variant="bold" style={styles.secondaryText}>Cancel</AppText>
                                        </TouchableOpacity>
                                    </>
                                )}
                            </>
                        )}
                    </View>
                </ScrollView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(20,22,49,0.55)' },
    scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: s(20), paddingVertical: s(28) },
    card: { width: '100%', maxWidth: 440, borderRadius: s(18), padding: s(20), backgroundColor: '#fff', alignItems: 'center', gap: s(12) },
    iconOuter: { width: s(66), height: s(66), borderRadius: s(33), alignItems: 'center', justifyContent: 'center' },
    iconInner: { width: s(52), height: s(52), borderRadius: s(26), alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: s(19), color: AppColors.second, textAlign: 'center' },
    message: { fontSize: s(13.5), lineHeight: s(20), color: MUTED, textAlign: 'center' },
    support: { fontSize: s(12), lineHeight: s(17), color: MUTED, textAlign: 'center', marginVertical: s(4) },
    emphasis: { color: AppColors.second, fontWeight: '700' },
    list: { width: '100%', backgroundColor: '#F5F5F8', borderRadius: s(12), padding: s(14), gap: s(9), marginTop: s(5) },
    listRow: { flexDirection: 'row', alignItems: 'center', gap: s(10) },
    listText: { flex: 1, color: '#383B5A', fontSize: s(13) },
    retention: { color: MUTED, fontSize: s(10.5), lineHeight: s(15), textAlign: 'left', width: '100%' },
    checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: s(10), width: '100%', marginBottom: s(6) },
    checkbox: { width: s(19), height: s(19), borderRadius: s(5), borderColor: RED, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: s(2) },
    checkboxChecked: { backgroundColor: RED },
    checkText: { flex: 1, fontSize: s(13), lineHeight: s(19), color: '#383B5A' },
    button: { width: '100%', minHeight: s(47), borderRadius: s(12), alignItems: 'center', justifyContent: 'center', padding: s(10) },
    red: { backgroundColor: RED },
    orange: { backgroundColor: AppColors.primary },
    buttonText: { color: '#fff', fontSize: s(15), textAlign: 'center' },
    secondaryButton: { width: '100%', minHeight: s(47), borderRadius: s(12), borderWidth: 1, borderColor: '#D5D6E0', alignItems: 'center', justifyContent: 'center', padding: s(10) },
    secondaryText: { color: AppColors.second, fontSize: s(15) },
    disabled: { opacity: 0.45 },
    error: { color: RED, fontSize: s(12), textAlign: 'center' },
});
