import useErrorDispatcher from '@pagopa/selfcare-common-frontend/lib/hooks/useErrorDispatcher';
import { uniqueId } from 'lodash';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useIsPagoPaUser } from '../hooks/useIsPagoPaUser';
import { useSelectedParty } from '../hooks/useSelectedParty';
import ROUTES from '../routes';
import { ENV } from '../utils/env';

type DashboardUrlParams = {
  partyId: string;
};

const requirePartyId = (partyId?: string): string => {
  if (!partyId) {
    throw new Error('Using withSelectedParty under a path without partyId');
  }
  return partyId;
};

export default function withSelectedParty<T>(
  WrappedComponent: React.ComponentType<T>
): React.ComponentType<T> {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const ComponentWithSelectedParty = (props: T) => {
    const { fetchSelectedParty } = useSelectedParty();
    const { partyId } = useParams<DashboardUrlParams>();
    const history = useNavigate();
    const isPagoPa = useIsPagoPaUser();

    const addError = useErrorDispatcher();

    const doFetch = (): void => {
      const requiredPartyId = requirePartyId(partyId);
      const redirectPath = isPagoPa ? ENV.ROUTES.ADMIN_SEARCH : ROUTES.PARTY_SELECTION.path;
      fetchSelectedParty(requiredPartyId).catch((reason) => {
        const invalidState =
          reason instanceof Error && reason.message.startsWith('INVALID_PARTY_STATE_')
            ? reason.message.replace('INVALID_PARTY_STATE_', '')
            : undefined;
        addError({
          id: uniqueId(`${ComponentWithSelectedParty.displayName}-`),
          blocking: false,
          error: reason,
          displayableDescription: invalidState ? "L'ente selezionato non è gestibile" : undefined,
          techDescription: invalidState
            ? `Requested a party (${requiredPartyId}) with a not handled state ${invalidState}`
            : `An error occurred while retrieving selected party having IPACode ${requiredPartyId} in component ${ComponentWithSelectedParty.displayName}`,
          onRetry: !invalidState ? doFetch : undefined,
          onClose: () => history(redirectPath),
          toNotify: !invalidState,
        });
      });
    };

    useEffect(() => {
      doFetch();
    }, [partyId]);
    return <WrappedComponent {...(props as any)} />;
  };

  // eslint-disable-next-line functional/immutable-data
  ComponentWithSelectedParty.displayName = `withSelectedParty(${displayName})`;

  return ComponentWithSelectedParty;
}
