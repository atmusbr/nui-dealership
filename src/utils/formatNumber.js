const numberFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

export const formatNumber = (value) => numberFormatter.format(value);
