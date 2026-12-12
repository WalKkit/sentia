import collection from "../../docs/cocktail-collection-flat/cocktails.json";

export type ClassicCocktail = {
  id: string;
  name: string;
  englishName: string;
  ingredients: string;
  method: string;
  image: string;
};

export const classicCocktails: ClassicCocktail[] = collection.map(
  ({ id, name, englishName, ingredients, method }) => ({
    id,
    name,
    englishName,
    ingredients,
    method,
    image: `/mixology/drinks-flat/${id}.png`,
  }),
);
