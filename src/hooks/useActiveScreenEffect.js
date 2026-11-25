import {useCallback} from 'react';
import {AppState} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

// Same contract as useFocusEffect, also reruns on returning to foreground.
export function useActiveScreenEffect(effect) {
    useFocusEffect(useCallback(() => {
        let cleanup;
        let previous = AppState.currentState;
        const run = () => {
            if (typeof cleanup === 'function') cleanup();
            cleanup = effect();
        };
        run();
        const subscription = AppState.addEventListener('change', next => {
            if (next === 'active' && previous !== 'active') run();
            previous = next;
        });
        return () => {
            subscription.remove();
            if (typeof cleanup === 'function') cleanup();
        };
    }, [effect]));
}
