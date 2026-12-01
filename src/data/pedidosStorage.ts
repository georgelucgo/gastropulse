import type { Order } from "@/types/order";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const DB_NAME = "gastropulse";
const STORE_NAME = "pedidos";
const STORAGE_KEY = "gp_pedidos";

// Abre o banco de dados IndexedDB.
function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains("cardapio")) {
        db.createObjectStore("cardapio");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Carrega os pedidos armazenados.
export async function carregarPedidos(): Promise<Order[] | null> {
  if (Platform.OS !== "web") {
    const dados = await AsyncStorage.getItem(STORAGE_KEY);
    return dados ? JSON.parse(dados) : null;
  }

  const db = await abrirBanco();

  const pedidos = await new Promise<Order[] | null>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(STORAGE_KEY);

    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);

    transaction.oncomplete = () => db.close();
    transaction.onabort = () => db.close();
  });

  // Migra os pedidos antigos do AsyncStorage.
  if (pedidos === null) {
    const dados = await AsyncStorage.getItem(STORAGE_KEY);

    if (dados) {
      const antigos: Order[] = JSON.parse(dados);
      await salvarPedidos(antigos);
      return antigos;
    }
  }

  return pedidos;
}

// Salva os pedidos e protege o estado de sincronização.
export async function salvarPedidos(pedidos: Order[]): Promise<void> {
  if (Platform.OS !== "web") {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pedidos));
    return;
  }

  const db = await abrirBanco();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(STORAGE_KEY);

    request.onsuccess = () => {
      const existentes: Order[] = request.result ?? [];

      const atualizados = pedidos.map((pedido) => {
        const existente = existentes.find((p) => p.id === pedido.id);

        return {
          ...pedido,
          isSynced: pedido.isSynced || existente?.isSynced === true,
        };
      });

      store.put(atualizados, STORAGE_KEY);
    };

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function registrarSincronizacao(): Promise<void> {
  if (Platform.OS !== "web") return;
  if (__DEV__) return;
  if (!("serviceWorker" in navigator)) return;

  const registration = await navigator.serviceWorker.ready;

  const registro = registration as ServiceWorkerRegistration & {
    sync?: {
      register(tag: string): Promise<void>;
    };
  };

  // Registra a sincronização em segundo plano.
  if (registro.sync) {
    try {
      await registro.sync.register("sincronizar-pedidos");
    } catch (erro) {
      console.error("Erro ao registrar Background Sync:", erro);
    }
  }

  // Tenta sincronizar imediatamente quando estiver online.
  if (navigator.onLine) {
    registration.active?.postMessage({
      type: "SINCRONIZAR_PEDIDOS",
    });
  }
}
