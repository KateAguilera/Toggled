import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { FirstRunTourOverlay } from "@/components/FirstRunTour";
import {
  getSavedFirstRunTourStep,
  isFirstRunTourCompleted,
  markFirstRunTourCompleted,
  saveFirstRunTourStep,
} from "@/lib/firstRunTourStorage";
import { FIRST_RUN_TOUR_STEP_COUNT } from "@/lib/firstRunTourSteps";

type FirstRunTourContextValue = {
  activeStep: number | null;
  setHomeReady: (ready: boolean) => void;
  armTourFromOnboarding: (workspaceId: string) => void;
};

const FirstRunTourContext = createContext<FirstRunTourContextValue | null>(null);

export function useFirstRunTour(): FirstRunTourContextValue {
  const ctx = useContext(FirstRunTourContext);
  if (!ctx) {
    throw new Error("useFirstRunTour must be used within FirstRunTourProvider");
  }
  return ctx;
}

export function useFirstRunTourOptional(): FirstRunTourContextValue | null {
  return useContext(FirstRunTourContext);
}

function isStepReady(stepIndex: number, homeReady: boolean, brandReady: boolean): boolean {
  if (stepIndex <= 3 || stepIndex === 8) return homeReady;
  return brandReady;
}

export function FirstRunTourProvider({ children }: { children: ReactNode }) {
  const { currentWorkspace } = useWorkspace();
  const location = useLocation();
  const workspaceId = currentWorkspace?.id ?? null;

  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [pendingStart, setPendingStart] = useState(false);
  const [homeReady, setHomeReady] = useState(false);
  const [brandReady, setBrandReady] = useState(false);

  const completeTour = useCallback(() => {
    if (workspaceId) {
      markFirstRunTourCompleted(workspaceId);
    }
    setActiveStep(null);
    setPendingStart(false);
  }, [workspaceId]);

  const armTourFromOnboarding = useCallback((wsId: string) => {
    if (isFirstRunTourCompleted(wsId)) return;
    setPendingStart(true);
    saveFirstRunTourStep(wsId, 0);
  }, []);

  const goToStep = useCallback(
    (step: number) => {
      if (!workspaceId) return;
      setActiveStep(step);
      saveFirstRunTourStep(workspaceId, step);
    },
    [workspaceId],
  );

  const nextStep = useCallback(() => {
    if (activeStep == null) return;
    if (activeStep >= FIRST_RUN_TOUR_STEP_COUNT - 1) {
      completeTour();
      return;
    }
    goToStep(activeStep + 1);
  }, [activeStep, completeTour, goToStep]);

  const skipTour = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const completeFromClick = useCallback(() => {
    completeTour();
  }, [completeTour]);

  const advanceToStep = useCallback(
    (step: number) => {
      goToStep(step);
    },
    [goToStep],
  );

  useEffect(() => {
    if (!workspaceId || isFirstRunTourCompleted(workspaceId)) {
      setActiveStep(null);
      setPendingStart(false);
      return;
    }

    const saved = getSavedFirstRunTourStep(workspaceId);
    if (saved == null) return;

    setPendingStart(true);

    if (location.pathname.includes("/brand-dna") && saved === 3) {
      saveFirstRunTourStep(workspaceId, 4);
      setActiveStep(4);
      return;
    }

    if (location.pathname.includes("/home") && saved === 7) {
      saveFirstRunTourStep(workspaceId, 8);
      setActiveStep(8);
    }
  }, [workspaceId, location.pathname]);

  useEffect(() => {
    if (!workspaceId || !pendingStart || isFirstRunTourCompleted(workspaceId)) return;

    const targetStep = activeStep ?? getSavedFirstRunTourStep(workspaceId) ?? 0;
    if (activeStep == null && isStepReady(targetStep, homeReady, brandReady)) {
      setActiveStep(targetStep);
    }
  }, [workspaceId, pendingStart, activeStep, homeReady, brandReady]);

  useEffect(() => {
    if (activeStep === 3 && location.pathname.includes("/brand-dna")) {
      goToStep(4);
      return;
    }
    if (activeStep === 7 && location.pathname.includes("/home")) {
      goToStep(8);
    }
  }, [activeStep, location.pathname, goToStep]);

  useEffect(() => {
    if (!location.pathname.includes("/brand-dna")) {
      setBrandReady(false);
      return;
    }
    const timer = window.setTimeout(() => setBrandReady(true), 150);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  const value = useMemo(
    () => ({
      activeStep,
      setHomeReady,
      armTourFromOnboarding,
    }),
    [activeStep, armTourFromOnboarding],
  );

  return (
    <FirstRunTourContext.Provider value={value}>
      {children}
      {activeStep != null &&
      workspaceId &&
      !isFirstRunTourCompleted(workspaceId) &&
      isStepReady(activeStep, homeReady, brandReady) ? (
        <FirstRunTourOverlay
          activeStep={activeStep}
          pathname={location.pathname}
          onNext={nextStep}
          onSkip={skipTour}
          onCompleteFromClick={completeFromClick}
          onAdvanceToStep={advanceToStep}
        />
      ) : null}
    </FirstRunTourContext.Provider>
  );
}

export function useFirstRunTourActiveStep(): number | null {
  const ctx = useContext(FirstRunTourContext);
  return ctx?.activeStep ?? null;
}
