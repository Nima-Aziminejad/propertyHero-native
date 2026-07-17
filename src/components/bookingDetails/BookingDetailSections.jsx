import React from 'react';
import {TouchableOpacity} from 'react-native';
import AppText from '../texts/AppText';
import {
    Divider,
    InfoRow,
    SectionTitle,
} from './BookingDetailParts';
import {styles} from '../../styles/bookingDetailsStyles';

export const AccountSection = React.memo(({booking, onGetDirections}) => (
    <>
        <SectionTitle title="Account detail & summary" />

        <InfoRow label="Name" value={booking.customer?.name} />

        <InfoRow
            label="Location"
            value={booking.location?.address}
            extra={(
                <TouchableOpacity
                    style={styles.directionButton}
                    onPress={onGetDirections}
                    activeOpacity={0.8}
                >
                    <AppText variant="bold" style={styles.directionText}>
                        Get Directions
                    </AppText>
                </TouchableOpacity>
            )}
        />

        <InfoRow label="Zipcode" value={booking.location?.postcode} />
        <InfoRow label="Phone no." value={booking.customer?.phone} />
        <InfoRow label="Email" value={booking.customer?.email} />
    </>
));

export const ScheduleSection = React.memo(({booking}) => (
    <>
        <Divider />
        <SectionTitle title="Schedule details" showInfo />
        <InfoRow
            label="Arrival time"
            value={booking.schedule?.formatted_datetime}
        />
        <InfoRow label="Timezone" value={booking.schedule?.timezone} />
        <InfoRow
            label="Assigned to"
            value={booking.assigned_to?.name}
            boldValue
        />
    </>
));

export const ServiceSection = React.memo(({booking}) => {
    const session = booking.session_number && booking.number_of_session
        ? `${booking.session_number} of ${booking.number_of_session}`
        : null;

    return (
        <>
            <Divider />
            <SectionTitle title="Type of service" />
            <InfoRow label="Industry" value="Cleaning Service" />
            <InfoRow label="Service" value={booking.service?.name} />
            <InfoRow label="Frequency" value={booking.service?.frequency} />
            <InfoRow label="Length" value={booking.service?.length} />
            <InfoRow label="Session" value={session} />
        </>
    );
});

export const ClockSection = React.memo(({
                                            booking,
                                            completed,
                                            hasStarted,
                                        }) => {
    if (!completed && !hasStarted) {
        return null;
    }

    const clock = booking?.clock ?? {};
    const pauses = Array.isArray(clock.pauses)
        ? clock.pauses
        : [];

    const workStatus =
        clock.provider_work_status;

    const statusLabel = completed
        ? 'Completed'
        : workStatus === 'paused'
            ? 'Paused'
            : 'In progress';

    return (
        <>
            <Divider />

            <SectionTitle title="Clock in log" />

            <InfoRow
                label="Clocked in"
                value={
                    clock.started_at
                        ?.formatted_datetime
                }
            />


            {pauses.length > 0 ? (
                <InfoRow
                    label="Total pause"
                    value={
                        clock.total_pause_time
                        ?? (
                            clock.is_paused
                                ? 'Pause currently active'
                                : 'Less than 1 Min'
                        )
                    }
                />
            ) : null}

            <InfoRow
                label="Completed"
                value={
                    clock.completed_at
                        ?.formatted_datetime
                }
            />

            {completed ? (
                <InfoRow
                    label="Time reported"
                    value={clock.reported_time}
                />
            ) : null}

            <InfoRow
                label="Status"
                value={statusLabel}
            />
        </>
    );
});

export const NotesSection = React.memo(({notes}) => {
    if (!notes) {
        return null;
    }

    return (
        <>
            <Divider />
            <SectionTitle title="Notes" />
            <InfoRow label="Notes" value={notes} />
        </>
    );
});
