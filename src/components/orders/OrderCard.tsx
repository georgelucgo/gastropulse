import { Colors } from "@/constants/theme";
import { MOCK_DISHES } from "@/data/mockDishes";
import type { Dish } from "@/types/dish";
import type { Order } from "@/types/order";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface OrderCardProps {
  order: Order;
  dish?: Dish;
  onAdvance?: () => void;
}

export default function OrderCard({
  order,
  dish: prato,
  onAdvance,
}: OrderCardProps) {
  const dish = prato || MOCK_DISHES.find((item) => item.id === order.dishId);

  const statusText = {
    received: "Recebido",
    preparing: "Preparando",
    delivering: "Saiu para entrega",
    delivered: "Entregue",
  };

  const steps = ["received", "preparing", "delivering", "delivered"];
  const etapaAtual = steps.indexOf(order.status);

  if (!dish) return null;

  return (
    <View style={styles.card}>
      <View style={styles.linha}>
        <Text style={styles.numero}>Pedido #{order.id}</Text>
        <Text style={styles.status}>{statusText[order.status]}</Text>
      </View>

      {order.priority && (
        <Text style={styles.status}>PRO · Preparo prioritário</Text>
      )}
      <View style={styles.linhaPrato}>
        <Image
          source={
            typeof dish.image === "string" ? { uri: dish.image } : dish.image
          }
          style={styles.imagem}
        />
        <View style={styles.informacoes}>
          <Text style={styles.nome}>{dish.name}</Text>
          <Text style={styles.cinza}>{dish.restaurant}</Text>
          <Text style={styles.cinza}>{order.quantity} unidade(s)</Text>
          <Text style={styles.preco}>
            R$ {order.total.toFixed(2).replace(".", ",")}
          </Text>
        </View>
      </View>

      <View style={styles.progresso}>
        {steps.map((step, index) => (
          <View
            key={step}
            style={[styles.etapa, index <= etapaAtual && styles.etapaAtiva]}
          />
        ))}
      </View>

      <Text style={styles.cinza}>
        {new Date(order.createdAt).toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </Text>
      <Text style={styles.cinza}>
        {order.isSynced
          ? Platform.OS === "web"
            ? "Salvo / sincronizado"
            : "Salvo / sincronizado (simulação)"
          : "Pendente offline"}
      </Text>

      {onAdvance && order.status !== "delivered" && (
        <Pressable style={styles.botao} onPress={onAdvance}>
          <Text style={styles.textoBotao}>Avançar status (teste)</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  linha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  numero: { fontSize: 15, fontWeight: "700", color: Colors.text },
  status: { fontSize: 12, fontWeight: "700", color: Colors.primary },
  linhaPrato: { flexDirection: "row", gap: 12, marginBottom: 12 },
  imagem: { width: 86, height: 86, borderRadius: 12 },
  informacoes: { flex: 1, gap: 3 },
  nome: { fontSize: 15, fontWeight: "700", color: Colors.text },
  cinza: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  preco: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.primary,
    marginTop: 4,
  },
  progresso: { flexDirection: "row", gap: 5, marginVertical: 12 },
  etapa: {
    flex: 1,
    height: 7,
    borderRadius: 6,
    backgroundColor: Colors.border,
  },
  etapaAtiva: { backgroundColor: Colors.primary },
  botao: {
    padding: 10,
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    marginTop: 10,
  },
  textoBotao: { color: Colors.primary, fontWeight: "700" },
});
