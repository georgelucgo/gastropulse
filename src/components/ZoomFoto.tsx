import { useEffect } from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GestureDetector, GestureHandlerRootView, usePinchGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { Minus, Plus, X } from "lucide-react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  foto: string | number;
}

export default function ZoomFoto({ visible, onClose, foto }: Props) {
  const escala = useSharedValue(1);

  useEffect(() => {
    if (visible) escala.value = 1;
  }, [visible, escala]);

  // O Gesture Handler 3 já está instalado no GastroPulse.
  const pinça = usePinchGesture({
    onUpdate: (evento) => {
      escala.value = Math.max(1, Math.min(3, escala.value * evento.scaleChange));
    },
  });

  const imagemAnimada = useAnimatedStyle(() => ({
    transform: [{ scale: escala.value }],
  }));

  function mudarZoom(valor: number) {
    escala.value = Math.max(1, Math.min(3, escala.value + valor));
  }

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.tela}>
        <SafeAreaView style={styles.tela} edges={["top", "bottom"]}>
          <View style={styles.cabecalho}>
            <Pressable style={styles.botao} onPress={onClose} accessibilityLabel="Fechar zoom">
              <X color="white" size={22} />
              <Text style={styles.texto}>Fechar</Text>
            </Pressable>
            <Text style={styles.texto}>Zoom PRO</Text>
          </View>
          <View style={styles.areaFoto}>
            <GestureDetector gesture={pinça}>
              <Animated.View style={[styles.areaFoto, imagemAnimada]}>
                <Image
                  source={typeof foto === "string" ? { uri: foto } : foto}
                  style={styles.imagem}
                  resizeMode="contain"
                />
              </Animated.View>
            </GestureDetector>
          </View>
          <Text style={styles.instrucao}>Use dois dedos para ampliar a foto</Text>
          <View style={styles.controles}>
            <Pressable onPress={() => mudarZoom(-0.5)} style={styles.botao} accessibilityLabel="Diminuir zoom">
              <Minus color="white" size={19} />
              <Text style={styles.texto}>Zoom</Text>
            </Pressable>
            <Pressable onPress={() => mudarZoom(0.5)} style={styles.botao} accessibilityLabel="Aumentar zoom">
              <Plus color="white" size={19} />
              <Text style={styles.texto}>Zoom</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#111" },
  cabecalho: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 10 },
  botao: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10 },
  texto: { color: "white", fontWeight: "600" },
  areaFoto: { flex: 1, width: "100%", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  imagem: { width: "100%", height: "100%" },
  instrucao: { color: "#DDD", textAlign: "center", paddingVertical: 10 },
  controles: { flexDirection: "row", justifyContent: "space-around", paddingBottom: 14 },
});
