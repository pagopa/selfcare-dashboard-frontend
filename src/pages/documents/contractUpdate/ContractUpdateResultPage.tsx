import { Box, Stack, Typography } from '@mui/material';
import { IllusMICompleted, IllusMIMaintenance, MIButton } from '@pagopa/mui-italia';
import { usePermissions } from '@pagopa/selfcare-common-frontend/lib/hooks/usePermissions';
import { Actions } from '@pagopa/selfcare-common-frontend/lib/utils/constants';
import { resolvePathVariables } from '@pagopa/selfcare-common-frontend/lib/utils/routes-utils';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useAppSelector } from '../../../redux/hooks';
import { partiesSelectors } from '../../../redux/slices/partiesSlice';
import { DASHBOARD_ROUTES } from '../../../routes';
import { fetchProductsContractUpdateStatus } from '../../../services/contractUpdateService';
import { ENV } from '../../../utils/env';
import {
  getDocumentProductIds,
  getDocumentProducts,
  UPDATE_CONTRACT_ACTION,
} from '../list/productUtils';
import { ContractUpdateNextProductDialog } from './components/ContractUpdateNextProductDialog';

type Outcome = 'success' | 'error';

// The submitted product can still report contractUpdateRequired while its request is processed asynchronously,
// so it is excluded together with products already in progress to avoid proposing the same update again.
const useNextProductToUpdate = (
  enabled: boolean,
  partyId: string,
  productId: string,
  productIds: Array<string>
) => {
  const [nextProductId, setNextProductId] = useState<string>();

  useEffect(() => {
    if (!enabled || productIds.length === 0) {
      return;
    }
    // eslint-disable-next-line functional/no-let
    let active = true;
    fetchProductsContractUpdateStatus(partyId, productIds)
      .then((statuses) => {
        if (active) {
          setNextProductId(
            statuses.find(
              (s) =>
                s.productId !== productId && s.contractUpdateRequired && !s.contractUpdateInProgress
            )?.productId
          );
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enabled, partyId, productId, productIds]);

  return nextProductId;
};

const ContractUpdateResultPage = ({ outcome }: { outcome: Outcome }) => {
  const { t } = useTranslation();
  const history = useNavigate();
  const { partyId, productId } = useParams();
  if (!partyId || !productId) {
    throw new Error('Contract update result route requires partyId and productId');
  }
  const party = useAppSelector(partiesSelectors.selectPartySelected);
  const products = useAppSelector(partiesSelectors.selectPartySelectedProducts);
  const { productPermissions } = usePermissions();
  const documentProducts = useMemo(
    () => (party ? getDocumentProducts(party, products ?? []) : []),
    [party, products]
  );
  const productIds = useMemo(
    () =>
      getDocumentProductIds(
        documentProducts.filter(({ parentProductId }) =>
          productPermissions.some(
            ({ productId, actions }) =>
              productId === parentProductId &&
              actions.includes(Actions.ViewContract) &&
              actions.includes(UPDATE_CONTRACT_ACTION)
          )
        )
      ),
    [documentProducts, productPermissions]
  );
  const nextProductId = useNextProductToUpdate(
    outcome === 'success',
    partyId,
    productId,
    productIds
  );
  const [nextProductModalOpen, setNextProductModalOpen] = useState(false);
  // DASHBOARD_ROUTES must be read at render time: routes.tsx imports this module (circular import)
  const Illustration = outcome === 'success' ? IllusMICompleted : IllusMIMaintenance;
  const backRoute =
    outcome === 'success' ? DASHBOARD_ROUTES.DOCUMENTS.path : DASHBOARD_ROUTES.OVERVIEW.path;
  const goBack = () => history(resolvePathVariables(backRoute, { partyId }));

  return (
    <Box
      component="main"
      sx={{
        flexGrow: 1,
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        py: 8,
        px: 3,
        backgroundColor: (theme) => theme.colors.neutral.grey[50],
      }}
    >
      <Stack spacing={3} alignItems="center" sx={{ maxWidth: 368, textAlign: 'center' }}>
        <Illustration size={56} />
        <Stack spacing={1}>
          <Typography component="h1" variant="h4">
            {t(`contractUpdateWizard.result.${outcome}.title`)}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {t(`contractUpdateWizard.result.${outcome}.description`)}
          </Typography>
        </Stack>
      </Stack>
      <MIButton
        variant="contained"
        size="large"
        onClick={() => (nextProductId ? setNextProductModalOpen(true) : goBack())}
      >
        {t(`contractUpdateWizard.result.${outcome}.button`)}
      </MIButton>
      {nextProductId && (
        <ContractUpdateNextProductDialog
          open={nextProductModalOpen}
          productName={
            documentProducts.find((product) => product.parentProductId === nextProductId)?.product
              .title ??
            products?.find((product) => product.id === nextProductId)?.title ??
            nextProductId
          }
          onClose={() => setNextProductModalOpen(false)}
          onBackToDocuments={goBack}
          onContinue={() =>
            history(resolvePathVariables(ENV.ROUTES.CONTRACT_UPDATE, {
                partyId,
                productId: nextProductId,
              }))
          }
        />
      )}
    </Box>
  );
};

export const ContractUpdateSuccessPage = () => <ContractUpdateResultPage outcome="success" />;

export const ContractUpdateErrorPage = () => <ContractUpdateResultPage outcome="error" />;
