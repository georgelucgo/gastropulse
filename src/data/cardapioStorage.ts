import { MOCK_DISHES } from "@/data/mockDishes";
import type { Dish } from "@/types/dish";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const CHAVE = "gp_cardapio";

export async function carregarPratos(): Promise<Dish[]> {
  const salvos = await AsyncStorage.getItem(CHAVE);

  const pratos: Dish[] = salvos ? JSON.parse(salvos) : MOCK_DISHES;

  if (Platform.OS !== "web") {
    return pratos;
  }

  try {
    const response = await fetch("/api/cardapio");

    if (!response.ok) {
      return pratos;
    }

    const cardapio: Partial<Dish>[] = await response.json();

    if (salvos) {
      return pratos;
    }

    return pratos.map((prato) => {
      const atualizado = cardapio.find((item) => item.id === prato.id);

      return {
        ...prato,
        ...atualizado,
      };
    });
  } catch {
    return pratos;
  }
}

export async function salvarPratos(pratos: Dish[]) {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(pratos));
}
