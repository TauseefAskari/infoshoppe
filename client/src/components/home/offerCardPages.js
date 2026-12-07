export const OFFERS_PER_PAGE = 4;

export function chunkOfferCards(offers) {
  const pages = [];
  for (let index = 0; index < offers.length; index += OFFERS_PER_PAGE) {
    pages.push(offers.slice(index, index + OFFERS_PER_PAGE));
  }
  return pages;
}
