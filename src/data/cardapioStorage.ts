import AsyncStorage from "@react-native-async-storage/async-storage";
import { MOCK_DISHES } from "@/data/mockDishes";
import type { Dish } from "@/types/dish";

const CHAVE = "gp_cardapio";

// Pega o cardápio salvo ou os pratos de exemplo na primeira execução.
export async function carregarPratos(): Promise<Dish[]> {
  const salvos = await AsyncStorage.getItem(CHAVE);
  return salvos ? JSON.parse(salvos) : MOCK_DISHES;
}

// Guarda as alterações, mesmo depois de fechar o app.
export async function salvarPratos(pratos: Dish[]) {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(pratos));
}
