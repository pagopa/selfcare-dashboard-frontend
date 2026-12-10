import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import { Box, Container, Typography } from '@mui/material';
import { ButtonNaked, MIButton } from '@pagopa/mui-italia';
import useErrorDispatcher from '@pagopa/selfcare-common-frontend/lib/hooks/useErrorDispatcher';
import useLoading from '@pagopa/selfcare-common-frontend/lib/hooks/useLoading';
import { usePermissions } from '@pagopa/selfcare-common-frontend/lib/hooks/usePermissions';
import { resolvePathVariables } from '@pagopa/selfcare-common-frontend/lib/utils/routes-utils';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation, useParams } from 'react-router';
import { useAppSelector } from '../../../../redux/hooks';
import { partiesSelectors } from '../../../../redux/slices/partiesSlice';
import { DASHBOARD_ROUTES } from '../../../../routes';
import { submitContractUpdate } from '../../../../services/contractUpdateService';
import { LOADING_TASK_CONTRACT_UPDATE } from '../../../../utils/constants';
import { ENV } from '../../../../utils/env';
import { UPDATE_CONTRACT_ACTION } from '../../list/productUtils';
import { CONTRACT_UPDATE_STEPS, useContractUpdateWizard } from '../ContractUpdateWizardContext';
import { stepComponents, stepValidators } from '../steps';
import { ContractUpdateExitDialog } from './ContractUpdateExitDialog';
import { ContractUpdateSubmitDialog } from './ContractUpdateSubmitDialog';

export const ContractUpdateWizardLayout = () => {
  const { t } = useTranslation();
  const history = useNavigate();
  const location = useLocation();
  const { partyId, productId } = useParams();
  if (!partyId || !productId) {
    throw new Error('Contract update wizard route requires partyId and productId');
  }
  const locationState = location.state as { returnTo?: string } | null;
  const party = useAppSelector(partiesSelectors.selectPartySelected);
  const products = useAppSelector(partiesSelectors.selectPartySelectedProducts);
  const { hasPermission } = usePermissions();
  const hasUpdateContractPermission = hasPermission(productId, UPDATE_CONTRACT_ACTION);
  const productName = products?.find((product) => product.id === productId)?.title ?? productId;
  const { state, dispatch } = useContractUpdateWizard();
  const addError = useErrorDispatcher();
  const setLoading = useLoading(LOADING_TASK_CONTRACT_UPDATE);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const stepId = CONTRACT_UPDATE_STEPS[state.activeStep];
  const StepContent = stepComponents[stepId];
  const isLastStep = state.activeStep === CONTRACT_UPDATE_STEPS.length - 1;

  useEffect(() => {
    stepHeading.current?.focus();
  }, [state.activeStep]);

  const confirmExit = () => {
    dispatch({ type: 'reset' });
    void history(resolvePathVariables(DASHBOARD_ROUTES.DOCUMENTS.path, { partyId }));
  };

  const goBack = () => {
    if (state.activeStep === 0) {
      void history(locationState?.returnTo ??
          resolvePathVariables(DASHBOARD_ROUTES.DOCUMENTS.path, { partyId }), { replace: true });
    } else {
      dispatch({ type: 'back' });
    }
  };

  const goNext = () => {
    const isStepValid = stepValidators[stepId]?.(state.draft) ?? true;
    if (!isStepValid) {
      dispatch({ type: 'showErrors' });
    } else if (isLastStep) {
      setSubmitModalOpen(true);
    } else {
      dispatch({ type: 'next' });
    }
  };

  const confirmSubmit = () => {
    if (!hasUpdateContractPermission) {
      void history(resolvePathVariables(DASHBOARD_ROUTES.DOCUMENTS.path, { partyId }), { replace: true });
      return;
    }

    // Closing the dialog before the request also prevents a double submission
    setSubmitModalOpen(false);
    setLoading(true);
    (party
      ? submitContractUpdate(party, productId, state.draft)
      : Promise.reject(new Error('Selected party not available'))
    )
      .then(() =>
        history(resolvePathVariables(ENV.ROUTES.CONTRACT_UPDATE_SUCCESS, { partyId, productId }), { replace: true })
      )
      .catch((reason) => {
        // The KO page is the user feedback, the error is only tracked
        addError({
          id: `CONTRACT_UPDATE_${partyId}_${productId}`,
          blocking: false,
          error: reason,
          techDescription: `An error occurred while requesting the contract update of party ${partyId} and product ${productId}`,
          toNotify: false,
        });
        void history(resolvePathVariables(ENV.ROUTES.CONTRACT_UPDATE_ERROR, { partyId, productId }), { replace: true });
      })
      .finally(() => setLoading(false));
  };

  return (
    <Container component="main" maxWidth={false} sx={{ maxWidth: 1032, py: 5 }}>
      <ButtonNaked
        component="button"
        color="text"
        size="medium"
        startIcon={<CloseIcon />}
        sx={{ color: (theme) => theme.colors.neutral.black }}
        onClick={() => setExitModalOpen(true)}
      >
        {t('contractUpdateWizard.exit')}
      </ButtonNaked>
      <Typography
        component="h1"
        variant="h4"
        ref={stepHeading}
        tabIndex={-1}
        sx={{
          mt: 2,
          mb: 2,
          color: (theme) => theme.colors.neutral.black,
          '&:focus': { outline: 'none' },
        }}
      >
        {t(`contractUpdateWizard.steps.${stepId}`)}
      </Typography>
      <StepContent />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 3, mt: 6 }}>
        <MIButton variant="outlined" startIcon={<ArrowBackIcon />} onClick={goBack}>
          {t('contractUpdateWizard.back')}
        </MIButton>
        <MIButton variant="contained" onClick={goNext}>
          {t('contractUpdateWizard.continue')}
        </MIButton>
      </Box>
      <ContractUpdateExitDialog
        open={exitModalOpen}
        onStay={() => setExitModalOpen(false)}
        onExit={confirmExit}
      />
      <ContractUpdateSubmitDialog
        open={submitModalOpen}
        productName={productName}
        partyName={party?.description}
        onBack={() => setSubmitModalOpen(false)}
        onConfirm={confirmSubmit}
      />
    </Container>
  );
};
