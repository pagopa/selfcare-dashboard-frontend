/* eslint-disable sonarjs/no-identical-functions */
import { Grid, Typography } from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Party } from '../../../../model/Party';
import { Product } from '../../../../model/Product';
import NotActiveProductCardContainer from './components/NotActiveProductCardContainer';

type Props = {
  party: Party;
  filteredProducts: Array<Product>;
};

export default function NotActiveProductsSection({ party, filteredProducts }: Readonly<Props>) {
  const { t } = useTranslation();

  return (
    <React.Fragment>
      <Typography variant="h5" component="h2" sx={{ fontSize: '22px' }} mt={5} mb={2}>
        {t('overview.notActiveProductsSection.title')}
      </Typography>
      <Grid container spacing={3}>
        {filteredProducts.map((product) => (
          <NotActiveProductCardContainer key={product.id} party={party} product={product} />
        ))}
      </Grid>
    </React.Fragment>
  );
}
