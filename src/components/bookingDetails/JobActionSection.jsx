import React from 'react';
import {View} from 'react-native';

import AppButton from '../buttons/AppButton';
import AppText from '../texts/AppText';

import {
    Divider,
} from './BookingDetailParts';

import {
    styles,
} from '../../styles/bookingDetailsStyles';

const WORK_STATUS_NOT_STARTED = 'not-started';
const WORK_STATUS_IN_PROGRESS = 'in-progress';
const WORK_STATUS_PAUSED = 'paused';
const WORK_STATUS_COMPLETED = 'completed';

const JobActionSection = ({
                              completed,
                              jobIsToday,
                              workStatus,
                              canManageJob,
                              isTeamJob,
                              isLeader,
                              locationLoading,
                              isNearJobForStart,
                              isNearJobForResume,
                              canStartJob,
                              canPauseJob,
                              canResumeJob,
                              canFinishJob,
                              clockAction,
                              onStartJob,
                              onPauseJob,
                              onResumeJob,
                              onFinishJob,
                          }) => {
    if (
        completed ||
        !jobIsToday ||
        workStatus === WORK_STATUS_COMPLETED
    ) {
        return null;
    }

    if (!canManageJob) {
        return (
            <>
                <Divider />

                <View
                    style={
                        styles.jobPermissionBox
                    }
                >
                    <AppText
                        variant="medium"
                        style={
                            styles.jobPermissionText
                        }
                    >
                        {isTeamJob && !isLeader
                            ? 'Only the team leader can manage job.'
                            : 'You do not have permission to manage this job.'}
                    </AppText>
                </View>
            </>
        );
    }

    if (
        workStatus === WORK_STATUS_NOT_STARTED
    ) {
        return (
            <>
                <Divider />

                <View style={styles.fixBox}>
                    <AppButton
                        title={
                            locationLoading
                                ? 'Checking Location'
                                : isNearJobForStart
                                    ? 'Start Job'
                                    : 'Too Far Away'
                        }
                        onPress={onStartJob}
                        loading={
                            clockAction === 'start' ||
                            locationLoading
                        }
                        disabled={
                            Boolean(clockAction) ||
                            !canStartJob
                        }
                        style={
                            styles.clockButton
                        }
                        textStyle={
                            styles.clockButtonText
                        }
                    />
                </View>
            </>
        );
    }

    if (
        workStatus === WORK_STATUS_IN_PROGRESS
    ) {
        return (
            <>
                <Divider />

                <View
                    style={styles.jobActionRow}
                >
                    <AppButton
                        title="Pause Job"
                        onPress={onPauseJob}
                        loading={
                            clockAction === 'pause'
                        }
                        disabled={
                            Boolean(clockAction) ||
                            !canPauseJob
                        }
                        fullWidth={false}
                        outline
                        style={
                            styles.jobActionButton
                        }
                        textStyle={
                            styles.clockButtonText
                        }
                    />

                    <AppButton
                        title="Finish Job"
                        onPress={onFinishJob}
                        loading={
                            clockAction === 'finish'
                        }
                        disabled={
                            Boolean(clockAction) ||
                            !canFinishJob ||
                            locationLoading
                        }
                        fullWidth={false}
                        style={
                            styles.jobActionButton
                        }
                        textStyle={
                            styles.clockButtonText
                        }
                    />
                </View>
            </>
        );
    }

    if (
        workStatus === WORK_STATUS_PAUSED
    ) {
        return (
            <>
                <Divider />

                <View style={styles.fixBox}>
                    <AppButton
                        title={
                            locationLoading
                                ? 'Checking Location'
                                : isNearJobForResume
                                    ? 'Resume Job'
                                    : 'Return to Job Location'
                        }
                        onPress={onResumeJob}
                        loading={
                            clockAction === 'resume' ||
                            locationLoading
                        }
                        disabled={
                            Boolean(clockAction) ||
                            !canResumeJob
                        }
                        style={
                            styles.clockButton
                        }
                        textStyle={
                            styles.clockButtonText
                        }
                    />
                </View>
            </>
        );
    }

    return null;
};

export default JobActionSection;