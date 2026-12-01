import { Colors } from "@/constants/theme";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Crown } from "lucide-react-native";

type ProModalProps = {
  visible: boolean;
  onClose: () => void;
  onActivate: () => void;
};

// Este modal é uma DEMONSTRAÇÃO da assinatura, sem cobrança real.
export default function ProModal({
  visible,
  onClose,
  onActivate,
}: ProModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.fundo}>
        <View style={styles.caixa}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Crown size={25} color={Colors.primary} /><Text style={styles.titulo}>GastroPulse Pass</Text></View>
          <Text style={styles.texto}>
            Cupons ilimitados, zoom das fotos, informações nutricionais e
            prioridade nos pedidos.
          </Text>
          <Text style={styles.preco}>R$ 9,90 / mês</Text>
          <Text style={styles.aviso}>
            Ativação apenas para demonstrar o plano PRO na atividade.
          </Text>

          <Pressable style={styles.botao} onPress={onActivate}>
            <Text style={styles.botaoTexto}>Ativar PRO (demonstração)</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.fechar}>
            <Text style={styles.texto}>Agora não</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, justifyContent: "flex-end", backgroundColor: "#0009" },
  caixa: {
    backgroundColor: "white",
    padding: 24,
    paddingBottom: 36,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    alignItems: "center",
  },
  titulo: {
    fontSize: 23,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 12,
  },
  texto: { textAlign: "center", color: Colors.textSecondary, lineHeight: 21 },
  preco: {
    color: Colors.primary,
    fontWeight: "800",
    fontSize: 24,
    marginTop: 18,
  },
  aviso: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    marginVertical: 14,
  },
  botao: {
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  botaoTexto: { color: "white", fontWeight: "700" },
  fechar: { padding: 14 },
});
