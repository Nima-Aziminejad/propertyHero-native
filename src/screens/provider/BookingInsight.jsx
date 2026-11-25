import React, {useCallback, useMemo, useRef, useState,} from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';
import Modal from 'react-native-modal';
import {Feather,} from '@expo/vector-icons';
import {s,} from 'react-native-size-matters';
import {showMessage,} from 'react-native-flash-message';
import {providerApi,} from '../../api';
import AppText from '../../components/texts/AppText';
import {AppColors,} from '../../styles/colors';
import {sharedPaddingHorizontal, sharedPaddingTop,} from '../../styles/sharedStyles';
const PROPERTY_AGE_OPTIONS = [
    {
        value: 'new',
        label: 'New',
    },
    {
        value: 'under_5_years',
        label: 'Under 5 years',
    },
    {
        value: '5_to_10_years',
        label: '5–10 years',
    },
    {
        value: '11_to_20_years',
        label: '11–20 years',
    },
    {
        value: '21_to_40_years',
        label: '21–40 years',
    },
    {
        value: 'over_40_years',
        label: 'Over 40 years',
    },
    {
        value: 'unknown',
        label: 'Unknown',
    },
];
const PET_OPTIONS = [
    {
        value: 'dog',
        label: 'Dog',
    },
    {
        value: 'cat',
        label: 'Cat',
    },
    {
        value: 'bird',
        label: 'Bird',
    },
    {
        value: 'rabbit',
        label: 'Rabbit',
    },
    {
        value: 'other',
        label: 'Other',
    },
];
const FLOORING_OPTIONS = [
    {
        value: 'carpet',
        label: 'Carpet',
    },
    {
        value: 'tile',
        label: 'Tile',
    },
    {
        value: 'timber',
        label: 'Timber',
    },
    {
        value: 'laminate',
        label: 'Laminate',
    },
    {
        value: 'vinyl',
        label: 'Vinyl',
    },
    {
        value: 'concrete',
        label: 'Concrete',
    },
    {
        value: 'other',
        label: 'Other',
    },
];
const PROPERTY_FEATURE_OPTIONS = [
    {
        value: 'balcony',
        label: 'Balcony',
    },
    {
        value: 'garage',
        label: 'Garage',
    },
    {
        value: 'stairs',
        label: 'Stairs',
    },
    {
        value: 'lift',
        label: 'Lift',
    },
    {
        value: 'outdoor_area',
        label: 'Outdoor area',
    },
    {
        value: 'fireplace',
        label: 'Fireplace',
    },
    {
        value: 'other',
        label: 'Other',
    },
];
const MOULD_LOCATION_OPTIONS = [
    {
        value: 'bathroom',
        label: 'Bathroom',
    },
    {
        value: 'kitchen',
        label: 'Kitchen',
    },
    {
        value: 'bedroom',
        label: 'Bedroom',
    },
    {
        value: 'living_room',
        label: 'Living room',
    },
    {
        value: 'laundry',
        label: 'Laundry',
    },
    {
        value: 'windows',
        label: 'Windows',
    },
    {
        value: 'ceiling',
        label: 'Ceiling',
    },
    {
        value: 'walls',
        label: 'Walls',
    },
    {
        value: 'other',
        label: 'Other',
    },
];
const ADDITIONAL_ISSUE_OPTIONS = [
    {
        value: 'cobwebs',
        label: 'Cobwebs',
    },
    {
        value: 'bad_odour',
        label: 'Bad odour',
    },
    {
        value: 'rubbish',
        label: 'Rubbish',
    },
    {
        value: 'salt_residue',
        label: 'Salt residue',
    },
    {
        value: 'pet_hair',
        label: 'Pet hair',
    },
    {
        value: 'pet_stains',
        label: 'Pet stains',
    },
    {
        value: 'heavy_clutter',
        label: 'Heavy clutter',
    },
    {
        value: 'other',
        label: 'Other',
    },
];
const EMPTY_FORM = {
    propertyAgeRange: null,
    propertyConditionScore: null,
    hasPet: null,
    petTypes: [],
    flooringTypes: [],
    propertyFeatures: [],
    mouldLevel: null,
    mouldLocations: [],
    greaseLevel: null,
    dustLevel: null,
    soapScumLevel: null,
    hardWaterStainLevel: null,
    constructionDustLevel: null,
    additionalIssues: [],
    customerWasPresent: null,
};

const normaliseForm = (insight) => {
    const source = insight?.data ?? {};
    return {
        ...EMPTY_FORM,
        propertyAgeRange: source.propertyAgeRange ?? null,
        propertyConditionScore: source.propertyConditionScore ?? null,
        hasPet: source.hasPet ?? null,
        petTypes: Array.isArray(source.petTypes) ? source.petTypes : [],
        flooringTypes: Array.isArray(source.flooringTypes) ? source.flooringTypes : [],
        propertyFeatures: Array.isArray(source.propertyFeatures) ? source.propertyFeatures : [],
        mouldLevel: source.mouldLevel ?? null,
        mouldLocations: Array.isArray(source.mouldLocations) ? source.mouldLocations : [],
        greaseLevel: source.greaseLevel ?? null,
        dustLevel: source.dustLevel ?? null,
        soapScumLevel: source.soapScumLevel ?? null,
        hardWaterStainLevel: source.hardWaterStainLevel ?? null,
        constructionDustLevel: source.constructionDustLevel ?? null,
        additionalIssues: Array.isArray(source.additionalIssues) ? source.additionalIssues : [],
        customerWasPresent: source.customerWasPresent ?? null,
    };
};

const resolveResponseData = (response) => {
    if (response?.id) {return response;}
    if (response?.data?.id) {return response.data;}
    if (response?.data?.data?.id) {return response.data.data;}
    return null;
};

const Section = ({title, description, children,}) => {
    return (
        <View style={styles.section}>
            <AppText variant="bold" style={styles.sectionTitle}>
                {title}
            </AppText>
            {description ? (
                <AppText style={styles.sectionDescription}>
                    {description}
                </AppText>
            ) : null}
            {children}
        </View>
    );
};

const Option = ({label, selected, disabled, onPress,}) => {
    return (
        <TouchableOpacity
            style={[
                styles.option,
                selected &&
                styles.optionSelected,
                disabled &&
                styles.controlDisabled,
            ]}
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.8}
        >
            <AppText
                variant={
                    selected
                        ? 'bold'
                        : undefined
                }
                style={[
                    styles.optionText,
                    selected &&
                    styles.optionTextSelected,
                ]}
            >
                {label}
            </AppText>
        </TouchableOpacity>
    );
};

const SingleChoice = ({value, options, disabled, onChange,}) => {
    return (
        <View style={styles.options}>
            {options.map(
                (option) => (
                    <Option
                        key={option.value}
                        label={option.label}
                        selected={
                            value === option.value}
                        disabled={disabled}
                        onPress={() => onChange(option.value)}
                    />
                )
            )}
        </View>
    );
};

const MultipleChoice = ({values, options, disabled, onChange,}) => {
    const selectedValues = Array.isArray(values) ? values : [];

    const toggleOption = (optionValue) => {
        if (selectedValues.includes(optionValue)) {
            onChange(selectedValues.filter((item) => item !== optionValue)
            );
            return;
        }

        onChange([
            ...selectedValues,
            optionValue,
        ]);
    };

    return (
        <View style={styles.options}>
            {options.map(
                (option) => (
                    <Option
                        key={option.value}
                        label={option.label}
                        selected={selectedValues.includes(option.value)}
                        disabled={disabled}
                        onPress={() =>toggleOption(option.value)}
                    />
                )
            )}
        </View>
    );
};

const BooleanChoice = ({value, disabled, onChange,}) => {
    return (
        <View style={styles.options}>
            <Option
                label="Yes"
                selected={
                    value === true
                }
                disabled={disabled}
                onPress={() =>
                    onChange(true)
                }
            />

            <Option
                label="No"
                selected={
                    value === false
                }
                disabled={disabled}
                onPress={() =>
                    onChange(false)
                }
            />
        </View>
    );
};

const ScoreChoice = ({value, disabled, minimum = 0, maximum = 10, onChange,}) => {
    const scores = useMemo(
        () => Array.from(
            {
                length:
                    maximum
                    - minimum
                    + 1,
            },
            (_, index) =>
                minimum + index
        ),
        [
            minimum,
            maximum,
        ]
    );

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
                false
            }
            contentContainerStyle={
                styles.scoreList
            }
        >
            {scores.map(
                (score) => (
                    <TouchableOpacity
                        key={score}
                        style={[
                            styles.score,
                            value === score &&
                            styles.scoreSelected,
                            disabled &&
                            styles.controlDisabled,
                        ]}
                        onPress={() =>
                            onChange(
                                score
                            )
                        }
                        disabled={
                            disabled
                        }
                        activeOpacity={0.8}
                    >
                        <AppText
                            variant="bold"
                            style={[
                                styles.scoreText,
                                value === score &&
                                styles.scoreTextSelected,
                            ]}
                        >
                            {score}
                        </AppText>
                    </TouchableOpacity>
                )
            )}
        </ScrollView>
    );
};

const BookingInsight = ({route, navigation,}) => {
    const jobId =
        route.params?.jobId;

    const initialInsight =
        route.params?.bookingInsight
        ?? null;

    const [
        insight,
        setInsight,
    ] = useState(
        initialInsight
    );

    const [
        form,
        setForm,
    ] = useState(
        normaliseForm(
            initialInsight
        )
    );

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [action, setAction,] = useState(null);
    const [completeModalVisible, setCompleteModalVisible,] = useState(false);

    const actionRef =
        useRef(false);

    const completed =
        insight?.status ===
        'completed'
        || insight?.isCompleted ===
        true;

    const canComplete =
        insight?.canComplete ===
        true
        && !completed;

    const readOnly =
        !canComplete;

    const updateField =
        useCallback(
            (field, value) => {
                setForm(
                    (current) => ({
                        ...current,
                        [field]: value,
                    })
                );
            },
            []
        );

    const draftRef = useRef({form, insight});
    draftRef.current = {form, insight};
    const loadInsight =
        useCallback(async (signal) => {
            if (!jobId) {
                showMessage({
                    message:
                        'The job ID is unavailable.',
                    type: 'danger',
                    icon: 'danger',
                });

                return;
            }

            const snapshot = draftRef.current;
            if (actionRef.current || JSON.stringify(snapshot.form) !== JSON.stringify(normaliseForm(snapshot.insight))) {
                setLoading(false);
                return;
            }
            setLoading(true);

            try {
                const response = await providerApi.getBookingInsight({jobId, signal});
                if (signal?.aborted || actionRef.current || draftRef.current.form !== snapshot.form) return;

                const result = resolveResponseData(response);

                if (!result?.id) {
                    throw new Error('The server did not return the property assessment.');
                }
                setInsight(result);
                setForm(normaliseForm(result));
            } catch (error) {
                if (signal?.aborted) return;
                showMessage({
                    message: error?.data?.message || error?.message || 'Unable to load the property assessment.',
                    type: 'danger',
                    icon: 'danger',
                    duration: 4000,
                });
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        }, [jobId]);

    useActiveScreenEffect(useCallback(() => {
        const controller = new AbortController();
        void loadInsight(controller.signal);
        return () => controller.abort();
    }, [loadInsight]));

    const validateCompletion =
        useCallback(() => {
            if (
                !form.propertyAgeRange
            ) {
                return 'Select the property age.';
            }

            if (
                form.propertyConditionScore ===
                null
            ) {
                return 'Select the property condition.';
            }

            if (
                form.hasPet === null
            ) {
                return 'Select whether pets are present.';
            }

            if (
                form.hasPet === true
                && form.petTypes.length === 0
            ) {
                return 'Select at least one pet type.';
            }

            if (
                form.flooringTypes.length ===
                0
            ) {
                return 'Select at least one flooring type.';
            }

            if (
                form.mouldLevel === null
            ) {
                return 'Select the mould level.';
            }

            if (
                form.mouldLevel > 0
                && form.mouldLocations.length === 0
            ) {
                return 'Select at least one mould location.';
            }

            const scoreFields = [
                [
                    'greaseLevel',
                    'grease level',
                ],
                [
                    'dustLevel',
                    'dust level',
                ],
                [
                    'soapScumLevel',
                    'soap scum level',
                ],
                [
                    'hardWaterStainLevel',
                    'hard-water stain level',
                ],
                [
                    'constructionDustLevel',
                    'construction dust level',
                ],
            ];

            for (
                const [
                    field,
                    label,
                ] of scoreFields
                ) {
                if (
                    form[field] === null
                ) {
                    return `Select the ${label}.`;
                }
            }

            if (
                form.customerWasPresent ===
                null
            ) {
                return 'Select whether the customer was present.';
            }

            return null;
        }, [form]);

    const saveDraft =
        useCallback(async () => {
            if (
                !canComplete
                || actionRef.current
            ) {
                return;
            }

            actionRef.current = true;
            setAction('draft');

            try {
                const response =
                    await providerApi
                        .saveBookingInsight({
                            jobId,
                            data: form,
                        });

                const result =
                    resolveResponseData(
                        response
                    );

                if (!result?.id) {
                    throw new Error(
                        'The server did not return the saved assessment.'
                    );
                }

                setInsight(result);

                setForm(
                    normaliseForm(
                        result
                    )
                );

                showMessage({
                    message:
                        'Assessment draft saved successfully.',
                    type: 'success',
                    icon: 'success',
                });
            } catch (error) {
                showMessage({
                    message:
                        error?.data?.message
                        || error?.message
                        || 'Unable to save the assessment.',
                    type: 'danger',
                    icon: 'danger',
                    duration: 4000,
                });
            } finally {
                actionRef.current = false;
                setAction(null);
            }
        }, [
            canComplete,
            form,
            jobId,
        ]);

    const submitCompletion =
        useCallback(async () => {
            if (
                !canComplete
                || actionRef.current
            ) {
                return;
            }

            actionRef.current = true;
            setAction('complete');

            try {
                const response =
                    await providerApi
                        .completeBookingInsight({
                            jobId,
                            data: form,
                        });

                const result =
                    resolveResponseData(
                        response
                    );

                if (!result?.id) {
                    throw new Error(
                        'The server did not return the completed assessment.'
                    );
                }

                setInsight(result);

                showMessage({
                    message:
                        'Property assessment completed successfully.',
                    type: 'success',
                    icon: 'success',
                });

                navigation.navigate(
                    'BookingDetails',
                    {
                        jobId,
                        refreshAssessment: Date.now(),
                    },
                    {
                        merge: true,
                    }
                );
            } catch (error) {
                showMessage({
                    message:
                        error?.data?.message
                        || error?.message
                        || 'Unable to complete the assessment.',
                    type: 'danger',
                    icon: 'danger',
                    duration: 4000,
                });
            } finally {
                actionRef.current = false;
                setAction(null);
            }
        }, [
            canComplete,
            form,
            jobId,
            navigation,
        ]);

    const completeAssessment =
        useCallback(() => {
            const validationError =
                validateCompletion();

            if (validationError) {
                showMessage({
                    message: validationError,
                    type: 'warning',
                    icon: 'warning',
                });

                return;
            }

            setCompleteModalVisible(true);
        }, [
            validateCompletion,
        ]);

    if (loading && !insight) {
        return (
            <View
                style={
                    styles.loadingContainer
                }
            >
                <ActivityIndicator
                    size="large"
                    color={
                        AppColors.primary
                    }
                />

                <AppText
                    style={
                        styles.loadingText
                    }
                >
                    Loading assessment...
                </AppText>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={
                    styles.scrollContent
                }
            >
                <View
                    style={
                        styles.statusCard
                    }
                >
                    <View
                        style={
                            styles.statusIcon
                        }
                    >
                        <Feather
                            name={
                                completed
                                    ? 'check-circle'
                                    : 'clipboard'
                            }
                            size={s(24)}
                            color={
                                completed
                                    ? '#239B56'
                                    : AppColors.primary
                            }
                        />
                    </View>

                    <View
                        style={
                            styles.statusContent
                        }
                    >
                        <AppText
                            variant="bold"
                            style={
                                styles.statusTitle
                            }
                        >
                            Initial Property
                            Assessment
                        </AppText>

                        <AppText
                            style={
                                styles.statusDescription
                            }
                        >
                            {completed
                                ? 'This assessment has been completed and is read-only.'
                                : 'Record the property condition during the initial visit.'}
                        </AppText>
                    </View>
                </View>

                <Section
                    title="Property age"
                >
                    <SingleChoice
                        value={
                            form.propertyAgeRange
                        }
                        options={
                            PROPERTY_AGE_OPTIONS
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'propertyAgeRange',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Property condition"
                    description="1 means very poor and 10 means excellent."
                >
                    <ScoreChoice
                        value={
                            form.propertyConditionScore
                        }
                        minimum={1}
                        maximum={10}
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'propertyConditionScore',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Pets"
                    description="Are pets present at this property?"
                >
                    <BooleanChoice
                        value={
                            form.hasPet
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            setForm(
                                (
                                    current
                                ) => ({
                                    ...current,
                                    hasPet:
                                    value,

                                    petTypes:
                                        value
                                            ? current.petTypes
                                            : [],
                                })
                            )
                        }
                    />

                    {form.hasPet === true ? (
                        <View
                            style={
                                styles.childField
                            }
                        >
                            <AppText
                                variant="bold"
                                style={
                                    styles.childTitle
                                }
                            >
                                Pet types
                            </AppText>

                            <MultipleChoice
                                values={
                                    form.petTypes
                                }
                                options={
                                    PET_OPTIONS
                                }
                                disabled={
                                    readOnly
                                }
                                onChange={(value) =>
                                    updateField(
                                        'petTypes',
                                        value
                                    )
                                }
                            />
                        </View>
                    ) : null}
                </Section>

                <Section
                    title="Flooring types"
                >
                    <MultipleChoice
                        values={
                            form.flooringTypes
                        }
                        options={
                            FLOORING_OPTIONS
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'flooringTypes',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Property features"
                >
                    <MultipleChoice
                        values={
                            form.propertyFeatures
                        }
                        options={
                            PROPERTY_FEATURE_OPTIONS
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'propertyFeatures',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Mould"
                    description="0 means no mould and 10 means severe mould."
                >
                    <ScoreChoice
                        value={
                            form.mouldLevel
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            setForm(
                                (
                                    current
                                ) => ({
                                    ...current,

                                    mouldLevel:
                                    value,

                                    mouldLocations:
                                        value === 0
                                            ? []
                                            : current
                                                .mouldLocations,
                                })
                            )
                        }
                    />

                    {form.mouldLevel > 0 ? (
                        <View
                            style={
                                styles.childField
                            }
                        >
                            <AppText
                                variant="bold"
                                style={
                                    styles.childTitle
                                }
                            >
                                Mould locations
                            </AppText>

                            <MultipleChoice
                                values={
                                    form.mouldLocations
                                }
                                options={
                                    MOULD_LOCATION_OPTIONS
                                }
                                disabled={
                                    readOnly
                                }
                                onChange={(value) =>
                                    updateField(
                                        'mouldLocations',
                                        value
                                    )
                                }
                            />
                        </View>
                    ) : null}
                </Section>

                <Section
                    title="Grease level"
                >
                    <ScoreChoice
                        value={
                            form.greaseLevel
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'greaseLevel',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Dust level"
                >
                    <ScoreChoice
                        value={
                            form.dustLevel
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'dustLevel',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Soap scum level"
                >
                    <ScoreChoice
                        value={
                            form.soapScumLevel
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'soapScumLevel',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Hard-water stain level"
                >
                    <ScoreChoice
                        value={
                            form.hardWaterStainLevel
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'hardWaterStainLevel',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Construction dust level"
                >
                    <ScoreChoice
                        value={
                            form.constructionDustLevel
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'constructionDustLevel',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Additional issues"
                >
                    <MultipleChoice
                        values={
                            form.additionalIssues
                        }
                        options={
                            ADDITIONAL_ISSUE_OPTIONS
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'additionalIssues',
                                value
                            )
                        }
                    />
                </Section>

                <Section
                    title="Customer presence"
                    description="Was the customer present during the assessment?"
                >
                    <BooleanChoice
                        value={
                            form.customerWasPresent
                        }
                        disabled={
                            readOnly
                        }
                        onChange={(value) =>
                            updateField(
                                'customerWasPresent',
                                value
                            )
                        }
                    />
                </Section>
            </ScrollView>

            {canComplete ? (
                <View
                    style={
                        styles.actionBar
                    }
                >
                    <TouchableOpacity
                        style={[
                            styles.draftButton,
                            action &&
                            styles.buttonDisabled,
                        ]}
                        onPress={
                            saveDraft
                        }
                        disabled={
                            Boolean(action)
                        }
                        activeOpacity={0.8}
                    >
                        {action === 'draft' ? (
                            <ActivityIndicator
                                size="small"
                                color={
                                    AppColors.primary
                                }
                            />
                        ) : (
                            <AppText
                                variant="bold"
                                style={
                                    styles.draftButtonText
                                }
                            >
                                Save Draft
                            </AppText>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.completeButton,
                            action &&
                            styles.buttonDisabled,
                        ]}
                        onPress={
                            completeAssessment
                        }
                        disabled={
                            Boolean(action)
                        }
                        activeOpacity={0.8}
                    >
                        {action ===
                        'complete' ? (
                            <ActivityIndicator
                                size="small"
                                color={
                                    AppColors.white
                                }
                            />
                        ) : (
                            <AppText
                                variant="bold"
                                style={
                                    styles.completeButtonText
                                }
                            >
                                Complete
                            </AppText>
                        )}
                    </TouchableOpacity>
                </View>
            ) : null}

            <Modal
                isVisible={completeModalVisible}
                backdropOpacity={0.45}
                animationIn="zoomIn"
                animationOut="zoomOut"
                useNativeDriver
                hideModalContentWhileAnimating
                onBackdropPress={() =>
                    setCompleteModalVisible(false)
                }
                onBackButtonPress={() =>
                    setCompleteModalVisible(false)
                }
            >
                <View style={styles.modalCard}>
                    <View style={styles.modalIcon}>
                        <Feather
                            name="check-circle"
                            size={s(36)}
                            color={AppColors.primary}
                        />
                    </View>

                    <AppText
                        variant="bold"
                        style={styles.modalTitle}
                    >
                        Complete Assessment?
                    </AppText>

                    <AppText
                        style={styles.modalMessage}
                    >
                        After completing this property assessment,
                        it will become read-only and cannot be edited.
                    </AppText>

                    <View style={styles.modalButtons}>
                        <TouchableOpacity
                            style={styles.modalCancelButton}
                            onPress={() =>
                                setCompleteModalVisible(false)
                            }
                            activeOpacity={0.8}
                        >
                            <AppText
                                variant="bold"
                                style={styles.modalCancelText}
                            >
                                Cancel
                            </AppText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.modalConfirmButton}
                            onPress={() => {
                                setCompleteModalVisible(false);
                                submitCompletion();
                            }}
                            activeOpacity={0.8}
                        >
                            <AppText
                                variant="bold"
                                style={styles.modalConfirmText}
                            >
                                Complete
                            </AppText>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

export default BookingInsight;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor:
        AppColors.lightGray,
    },

    scrollContent: {
        paddingTop:
        sharedPaddingTop,

        paddingHorizontal:
        sharedPaddingHorizontal,

        paddingBottom:
            s(120),

        rowGap:
            s(12),
    },

    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor:
        AppColors.lightGray,
    },

    loadingText: {
        marginTop:
            s(12),

        color:
        AppColors.medGray,
    },

    statusCard: {
        flexDirection: 'row',
        padding:
            s(15),
        borderRadius:
            s(14),
        backgroundColor:
        AppColors.white,
    },

    statusIcon: {
        width:
            s(44),
        height:
            s(44),
        borderRadius:
            s(22),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor:
        AppColors.lightGray,
    },

    statusContent: {
        flex: 1,
        marginLeft:
            s(12),
    },

    statusTitle: {
        fontSize:
            s(16),
        color:
        AppColors.second,
    },

    statusDescription: {
        marginTop:
            s(5),
        fontSize:
            s(13),
        lineHeight:
            s(19),
        color:
        AppColors.medGray,
    },

    section: {
        paddingHorizontal:
            s(15),

        paddingVertical:
            s(16),

        borderRadius:
            s(14),

        backgroundColor:
        AppColors.white,
    },

    sectionTitle: {
        fontSize:
            s(16),

        color:
        AppColors.second,
    },

    sectionDescription: {
        marginTop:
            s(5),

        marginBottom:
            s(13),

        fontSize:
            s(13),

        lineHeight:
            s(18),

        color:
        AppColors.medGray,
    },

    options: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap:
            s(8),

        marginTop:
            s(12),
    },

    option: {
        minHeight:
            s(38),

        justifyContent: 'center',

        paddingHorizontal:
            s(12),

        paddingVertical:
            s(8),

        borderWidth:
            1,

        borderColor:
            '#DDE2E6',

        borderRadius:
            s(8),

        backgroundColor:
        AppColors.white,
    },

    optionSelected: {
        borderColor:
        AppColors.primary,

        backgroundColor:
            '#FFF5EB',
    },

    optionText: {
        fontSize:
            s(13),

        color:
        AppColors.medGray,
    },

    optionTextSelected: {
        color:
        AppColors.primary,
    },

    childField: {
        marginTop:
            s(18),
    },

    childTitle: {
        fontSize:
            s(14),

        color:
        AppColors.second,
    },

    scoreList: {
        paddingTop:
            s(13),

        paddingRight:
            s(5),

        columnGap:
            s(8),
    },

    score: {
        width:
            s(38),

        height:
            s(38),

        borderWidth:
            1,

        borderColor:
            '#DDE2E6',

        borderRadius:
            s(19),

        alignItems: 'center',

        justifyContent: 'center',

        backgroundColor:
        AppColors.white,
    },

    scoreSelected: {
        borderColor:
        AppColors.primary,

        backgroundColor:
        AppColors.primary,
    },

    scoreText: {
        fontSize:
            s(13),

        color:
        AppColors.medGray,
    },

    scoreTextSelected: {
        color:
        AppColors.white,
    },

    controlDisabled: {
        opacity:
            0.65,
    },

    actionBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,

        height:
            s(100),

        flexDirection: 'row',

        alignItems: 'flex-start',

        columnGap:
            s(10),

        paddingTop:
            s(12),

        paddingHorizontal:
        sharedPaddingHorizontal,

        backgroundColor:
        AppColors.white,

        borderTopWidth:
            1,

        borderTopColor:
            '#EEF0F2',
    },

    draftButton: {
        flex: 1,
        height:
            s(42),

        alignItems: 'center',
        justifyContent: 'center',

        borderWidth:
            1,

        borderColor:
        AppColors.primary,

        borderRadius:
            s(8),

        backgroundColor:
        AppColors.white,
    },

    draftButtonText: {
        fontSize:
            s(14),

        color:
        AppColors.primary,
    },

    completeButton: {
        flex: 1,
        height:
            s(42),

        alignItems: 'center',
        justifyContent: 'center',

        borderRadius:
            s(8),

        backgroundColor:
        AppColors.primary,
    },

    completeButtonText: {
        fontSize:
            s(14),

        color:
        AppColors.white,
    },

    buttonDisabled: {
        opacity:
            0.6,
    },
    modalCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(18),
        padding: s(22),
    },

    modalIcon: {
        alignSelf: 'center',
        width: s(70),
        height: s(70),
        borderRadius: s(35),
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFF5EB',
        marginBottom: s(16),
    },

    modalTitle: {
        textAlign: 'center',
        fontSize: s(18),
        color: AppColors.second,
    },

    modalMessage: {
        marginTop: s(12),
        textAlign: 'center',
        fontSize: s(14),
        lineHeight: s(21),
        color: AppColors.medGray,
    },

    modalButtons: {
        flexDirection: 'row',
        marginTop: s(24),
        columnGap: s(10),
    },

    modalCancelButton: {
        flex: 1,
        height: s(44),
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: s(10),
        borderWidth: 1,
        borderColor: AppColors.primary,
        backgroundColor: AppColors.white,
    },

    modalConfirmButton: {
        flex: 1,
        height: s(44),
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: s(10),
        backgroundColor: AppColors.primary,
    },

    modalCancelText: {
        color: AppColors.primary,
        fontSize: s(14),
    },

    modalConfirmText: {
        color: AppColors.white,
        fontSize: s(14),
    },
});