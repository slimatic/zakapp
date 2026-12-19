import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { useOnboarding } from './context/OnboardingContext';
import {
    IdentityStep,
    MetalsStep,
    CashStep,
    InvestmentsStep,
    LiabilitiesStep,
    ReviewStep,
    WelcomeStep,
    ZakatSetupStep
} from './steps';

const steps = [
    { component: WelcomeStep, titleKey: '' }, // No title for welcome; WelcomeStep owns the h1
    { component: IdentityStep, titleKey: 'steps.identity.title' },
    { component: MetalsStep, titleKey: 'steps.metals.title' },
    { component: CashStep, titleKey: 'steps.cash.title' },
    { component: InvestmentsStep, titleKey: 'steps.investments.title' },
    { component: LiabilitiesStep, titleKey: 'steps.liabilities.title' },
    { component: ReviewStep, titleKey: 'steps.review.title' },
    { component: ZakatSetupStep, titleKey: 'steps.zakatSetup.title' }
];

export const OnboardingLayout: React.FC = () => {
    const { currentStep, totalSteps } = useOnboarding();
    const CurrentStepComponent = steps[currentStep]?.component || WelcomeStep;

    // Calculate progress percentage
    const progress = ((currentStep + 1) / totalSteps) * 100;

    const navigate = useNavigate();
    const { t } = useTranslation('onboarding');
    const { user, updateLocalProfile } = useAuth();
    const [showSkipConfirm, setShowSkipConfirm] = useState(false);

    const handleSkip = async () => {
        setShowSkipConfirm(false);
        if (user?.id) {
            // Mark as skipped in local prefs (legacy)
            localStorage.setItem(`zakapp_local_prefs_${user.id}`, JSON.stringify({
                skipped: true,
                completedAt: new Date().toISOString()
            }));

            // Update User Context to prevent Redirect Loop
            try {
                await updateLocalProfile({ isSetupCompleted: true });
            } catch (error) {
                console.error("OnboardingLayout: Failed to update profile, relying on local prefs fallback", error);
            }
        }
        navigate('/dashboard');
    };

    return (
        <main id="main-content" className="min-h-screen bg-surface-2 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
            {/* Learning Hub - Top Left */}
            <div className="absolute top-4 start-4 sm:top-8 sm:start-8 z-10">
                <Link
                    to="/learn"
                    target="_blank"
                    rel="noopener"
                    className="group flex items-center gap-2 bg-card px-4 py-2 rounded-full shadow-sm border border-border text-sm font-medium text-muted-foreground hover:text-secondary hover:border-secondary/50 hover:shadow-md transition-all"
                    title="Open ZakApp Learning Hub (opens in new tab)"
                >
                    <svg className="w-4 h-4 text-secondary group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    <span>Learning Hub</span>
                </Link>
            </div>

            {/* Skip Option - Top Right */}
            <div className="absolute top-4 end-4 sm:top-8 sm:end-8 z-10">
                <button
                    type="button"
                    onClick={() => setShowSkipConfirm(true)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium flex items-center gap-1 px-3 py-1 rounded-md hover:bg-muted"
                >
                    <span>{t('nav.skip')}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            <div className="sm:mx-auto sm:w-full sm:max-w-xl">
                {/* Wizard Card */}
                <div className="bg-card py-8 px-4 shadow-elev-3 border border-border sm:rounded-2xl sm:px-12 relative overflow-hidden">

                    {/* Header Section with Progress */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                                {t('nav.stepOf', { current: currentStep + 1, total: totalSteps })}
                            </span>
                            {/* Privacy Indicator */}
                            <div className="flex items-center text-xs text-muted-foreground bg-surface-2 px-2 py-1 rounded-md">
                                <Lock className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                                {t('nav.encryptedOnDevice')}
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div
                            role="progressbar"
                            aria-label={t('nav.stepOf', { current: currentStep + 1, total: totalSteps })}
                            aria-valuemin={1}
                            aria-valuemax={totalSteps}
                            aria-valuenow={currentStep + 1}
                            aria-valuetext={t('nav.stepOf', { current: currentStep + 1, total: totalSteps })}
                            className="w-full bg-muted rounded-full h-2 mb-6 overflow-hidden"
                        >
                            <div
                                className="bg-secondary h-full rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>

                        {currentStep > 0 && (
                            <h1 className="text-center font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                                {t(steps[currentStep].titleKey)}
                            </h1>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.25, ease: "easeOut" }}
                            className="min-h-[300px]"
                        >
                            <CurrentStepComponent />
                        </motion.div>
                    </AnimatePresence>
                </div>

                <p className="text-center text-xs text-muted-foreground mt-6">
                    {t('nav.privacyNote')}
                </p>
            </div>

            <Modal
                isOpen={showSkipConfirm}
                onClose={() => setShowSkipConfirm(false)}
                title={t('skip.title')}
            >
                <p className="text-sm text-muted-foreground">{t('skip.body')}</p>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={() => setShowSkipConfirm(false)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong px-4 text-sm font-medium text-foreground hover:bg-muted"
                    >
                        {t('skip.stay')}
                    </button>
                    <button
                        type="button"
                        onClick={handleSkip}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-secondary px-4 text-sm font-semibold text-secondary-foreground hover:bg-secondary/90"
                    >
                        {t('skip.leave')}
                    </button>
                </div>
            </Modal>
        </main>
    );
};
