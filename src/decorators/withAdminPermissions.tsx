import useErrorDispatcher from '@pagopa/selfcare-common-frontend/lib/hooks/useErrorDispatcher';
import {
  resetPermissions,
  setProductPermissions,
} from '@pagopa/selfcare-common-frontend/lib/redux/slices/permissionsSlice';
import { Dispatch } from '@reduxjs/toolkit';
import React, { useEffect, useState } from 'react';
import { useAppDispatch } from '../redux/hooks';
import {
  resetAdminProductRoles,
  setAdminProductRoles,
  setAdminRolesStatus,
} from '../redux/slices/adminRolesSlice';
import { getPermissionsAdminService } from '../services/adminService';

/**
 * Reloads PagoPA admin roles and permissions on each admin page entry.
 * Finish before mounting party pages, which replace the shared permissions with party actions.
 */
export const loadAdminPermissions = (dispatch: Dispatch): Promise<void> => {
  dispatch(resetPermissions());
  dispatch(resetAdminProductRoles());
  dispatch(setAdminRolesStatus('pending'));

  return getPermissionsAdminService()
    .then((res) => {
      const items = res.items ?? [];
      dispatch(
        setProductPermissions(
          items.map((p) => ({ productId: p.productId ?? '', actions: [...(p.permissions ?? [])] }))
        )
      );
      dispatch(
        setAdminProductRoles(
          items.map((i) => ({ productId: i.productId ?? '', role: i.role ?? '' }))
        )
      );
    })
    .catch((error) => {
      dispatch(setAdminRolesStatus('failed'));
      throw error;
    });
};

export default function withAdminPermissions<T>(
  WrappedComponent: React.ComponentType<T>
): React.ComponentType<T> {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const ComponentWithAdminPermissions = (props: T) => {
    const dispatch = useAppDispatch();
    const addError = useErrorDispatcher();
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
      loadAdminPermissions(dispatch)
        .catch((error: Error) =>
          addError({
            id: 'getPermissionsList-api-error',
            blocking: false,
            techDescription: 'Get permissions list failed',
            toNotify: false,
            error,
          })
        )
        .finally(() => setLoaded(true));
    }, []);

    return loaded ? <WrappedComponent {...(props as any)} /> : null;
  };

  // eslint-disable-next-line functional/immutable-data
  ComponentWithAdminPermissions.displayName = `withAdminPermissions(${displayName})`;

  return ComponentWithAdminPermissions;
}
