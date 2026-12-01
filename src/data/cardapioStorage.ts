import { MOCK_DISHES } from "@/data/mockDishes";
import type { Dish } from "@/types/dish";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const CHAVE = "gp_cardapio";
const PENDENTE = "gp_cardapio_backup_pendente";

// O cardápio tem seu próprio banco: não disputa versões com Pedidos/Service Worker.
const BANCO = "gastropulse-cardapio";
const TABELA = "cardapio";

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => {
      const db = pedido.result;
      if (!db.objectStoreNames.contains(TABELA)) db.createObjectStore(TABELA);
    };
    pedido.onsuccess = () => {
      const db = pedido.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    pedido.onerror = () => reject(pedido.error);
    pedido.onblocked = () => reject(new Error("O banco está bloqueado por outra aba."));
  });
}

async function lerBanco(): Promise<Dish[] | null> {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const transacao = db.transaction(TABELA, "readonly");
    const pedido = transacao.objectStore(TABELA).get(CHAVE);
    pedido.onsuccess = () => resolve(pedido.result ?? null);
    pedido.onerror = () => reject(pedido.error);
    transacao.oncomplete = () => db.close();
    transacao.onabort = () => { db.close(); reject(transacao.error); };
  });
}

async function gravarBanco(pratos: Dish[]): Promise<void> {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const transacao = db.transaction(TABELA, "readwrite");
    // JSON remove valores não clonáveis que podem causar DataCloneError no navegador.
    const dados: Dish[] = JSON.parse(JSON.stringify(pratos));
    transacao.objectStore(TABELA).put(dados, CHAVE);
    transacao.oncomplete = () => { db.close(); resolve(); };
    transacao.onabort = () => { db.close(); reject(transacao.error); };
    transacao.onerror = () => reject(transacao.error);
  });
}

// Lê os dados do banco anterior caso alguma edição tenha sido salva nele.
async function lerBancoAntigo(): Promise<Dish[] | null> {
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const pedido = indexedDB.open("gastropulse");
      pedido.onsuccess = () => resolve(pedido.result);
      pedido.onerror = () => reject(pedido.error);
    });
    if (!db.objectStoreNames.contains(TABELA)) { db.close(); return null; }
    return await new Promise<Dish[] | null>((resolve, reject) => {
      const tx = db.transaction(TABELA, "readonly");
      const pedido = tx.objectStore(TABELA).get(CHAVE);
      pedido.onsuccess = () => resolve(pedido.result ?? null);
      pedido.onerror = () => reject(pedido.error);
      tx.oncomplete = () => db.close();
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  } catch (erro) {
    console.warn("Não foi possível migrar o cardápio antigo:", erro);
    return null;
  }
}

export async function carregarPratos(): Promise<Dish[]> {
  const salvo = await AsyncStorage.getItem(CHAVE);
  const backup: Dish[] | null = salvo ? JSON.parse(salvo) : null;
  if (Platform.OS !== "web" || typeof indexedDB === "undefined") {
    return backup ?? MOCK_DISHES;
  }

  try {
    // Se uma gravação anterior usou o backup, ela tem prioridade na migração.
    if ((await AsyncStorage.getItem(PENDENTE)) === "1" && backup) {
      await gravarBanco(backup);
      await AsyncStorage.removeItem(PENDENTE);
      return backup;
    }

    const atual = await lerBanco();
    if (atual !== null) return atual;

    const inicial = (await lerBancoAntigo()) ?? backup ?? MOCK_DISHES;
    await gravarBanco(inicial);
    return inicial;
  } catch (erro) {
    console.error("Falha no IndexedDB do cardápio (leitura):", erro);
    return backup ?? MOCK_DISHES;
  }
}

export async function salvarPratos(pratos: Dish[]): Promise<void> {
  const json = JSON.stringify(pratos);
  if (Platform.OS === "web" && typeof indexedDB !== "undefined") {
    try {
      await gravarBanco(pratos);
      // Backup não obrigatório: o IndexedDB continua sendo a fonte principal.
      try {
        await AsyncStorage.setItem(CHAVE, json);
        await AsyncStorage.removeItem(PENDENTE);
      } catch (erro) {
        console.warn("Não foi possível atualizar o backup do cardápio:", erro);
      }
      return;
    } catch (erro) {
      console.error("Falha no IndexedDB do cardápio (gravação):", erro);
      // Se o navegador bloquear o IndexedDB, mantém o CRUD usável localmente.
      await AsyncStorage.setItem(CHAVE, json);
      await AsyncStorage.setItem(PENDENTE, "1");
      console.warn("Cardápio salvo temporariamente no armazenamento local.");
      return;
    }
  }
  await AsyncStorage.setItem(CHAVE, json);
}
