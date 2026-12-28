import { Alert, Linking } from 'react-native';

const WEBSITE_URL = 'https://property-hero.com.au';

export const PRIVACY_POLICY_URL =
    `${WEBSITE_URL}/privacy-policy`;

export const ACCOUNT_DELETION_URL =
    `${WEBSITE_URL}/account-deletion`;

const openWebsite = async (url) => {
    try {
        await Linking.openURL(url);
    } catch {
        Alert.alert(
            'Unable to open page',
            `Please visit ${url} using your browser.`
        );
    }
};

export const openPrivacyPolicy = () =>
    openWebsite(PRIVACY_POLICY_URL);

export const openAccountDeletionPage = () =>
    openWebsite(ACCOUNT_DELETION_URL);