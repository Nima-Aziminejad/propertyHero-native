import {
    File,
    Paths,
} from 'expo-file-system';

import * as Sharing from 'expo-sharing';

export const downloadAndShareBillingPdf =
    async ({
               batch,
               bytes,
           }) => {
        if (!batch?.id) {
            throw new Error(
                'A payment batch is required.'
            );
        }

        if (!bytes) {
            throw new Error(
                'The PDF data is unavailable.'
            );
        }

        const safeReference =
            String(
                batch.invoice_number ||
                `payment-batch-${batch.id}`
            ).replace(
                /[^A-Za-z0-9-_]/g,
                '-'
            );

        const file = new File(
            Paths.cache,
            `${safeReference}.pdf`
        );

        if (file.exists) {
            file.delete();
        }

        file.write(bytes);

        const sharingAvailable =
            await Sharing.isAvailableAsync();

        if (!sharingAvailable) {
            throw new Error(
                'File sharing is not available on this device.'
            );
        }

        await Sharing.shareAsync(
            file.uri,
            {
                mimeType:
                    'application/pdf',

                dialogTitle:
                    `Download ${batch.invoice_number}`,

                UTI:
                    'com.adobe.pdf',
            }
        );
    };