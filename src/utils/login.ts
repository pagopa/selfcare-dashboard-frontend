import { matchPath } from 'react-router';
import { ENV } from './env';

export const isAdminRoute = (pathname: string): boolean =>
  !!matchPath({ path: ENV.ROUTES.ADMIN, end: false }, pathname);

export const getLoginUrlForPath = (pathname: string): string =>
  isAdminRoute(pathname) ? ENV.URL_FE.LOGOUT_GOOGLE : `${ENV.URL_FE.LOGIN}/login`;
