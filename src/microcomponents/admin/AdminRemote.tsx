import { useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useStore } from 'react-redux';
import withAdminPermissions from '../../decorators/withAdminPermissions';
import { history } from '../../utils/history';
import RemoteRoutingAdmin from './RemoteRoutingAdmin';

const decorators = { withAdminPermissions };

/** Admin remote wired with the host history, store, theme and i18n. */
const AdminRemote = () => {
  const theme = useTheme();
  const store = useStore();
  const { i18n } = useTranslation();
  return (
    <RemoteRoutingAdmin
      history={history}
      store={store}
      theme={theme}
      i18n={i18n}
      decorators={decorators}
    />
  );
};

export default AdminRemote;
