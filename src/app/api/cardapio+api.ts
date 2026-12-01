const cardapio = [
  {
    id: "1",
    name: "Burger Gourmet Artesanal",
    price: 34.9,
    originalPrice: 42.0,
    prepTime: "15-20 min",
    tag: "Cupom Relâmpago",
  },
  {
    id: "2",
    name: "Pasta ao Pesto Fresco",
    price: 29.9,
    prepTime: "20-25 min",
    tag: "Destaque do Chef",
  },
  {
    id: "3",
    name: "Pizza Margherita Especial",
    price: 42.9,
    prepTime: "25-30 min",
    tag: "Mais Pedido",
  },
];

export function GET() {
  return Response.json(cardapio);
}
