import { useCallback, useRef, useState } from "react";
import {
  Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { Colors } from "@/constants/theme";
import { CATEGORIES } from "@/data/mockDishes";
import { carregarPratos, salvarPratos } from "@/data/cardapioStorage";
import type { Dish } from "@/types/dish";

export default function GestaoScreen() {
  const [pratos, setPratos] = useState<Dish[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [excluirId, setExcluirId] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  const [nome, setNome] = useState("");
  const [restaurante, setRestaurante] = useState("");
  const [categoria, setCategoria] = useState("burgers");
  const [preco, setPreco] = useState("");
  const [tempo, setTempo] = useState("");
  const [endereco, setEndereco] = useState("");
  const [imagem, setImagem] = useState<string | number | null>(null);

  const [cameraAberta, setCameraAberta] = useState(false);
  const [cameraPronta, setCameraPronta] = useState(false);
  const camera = useRef<CameraView>(null);
  const [permissao, pedirPermissao] = useCameraPermissions();

  useFocusEffect(useCallback(() => {
    let ativo = true;
    carregarPratos()
      .then(dados => { if (ativo) { setPratos(dados); setCarregado(true); } })
      .catch(() => { if (ativo) setErro("Não foi possível carregar o cardápio."); });
    return () => { ativo = false; };
  }, []));

  function limparFormulario() {
    setEditandoId(null);
    setNome("");
    setRestaurante("");
    setCategoria("burgers");
    setPreco("");
    setTempo("");
    setEndereco("");
    setImagem(null);
    setErro("");
    setMostrarFormulario(false);
    setCameraAberta(false);
  }

  function novoPrato() {
    if (!carregado) return;
    limparFormulario();
    setMostrarFormulario(true);
  }

  function editarPrato(prato: Dish) {
    setEditandoId(prato.id);
    setNome(prato.name);
    setRestaurante(prato.restaurant);
    setCategoria(prato.category);
    setPreco(String(prato.price).replace(".", ","));
    setTempo(prato.prepTime.replace(/[^0-9].*$/, ""));
    setEndereco(prato.address || "");
    setImagem(prato.image);
    setErro("");
    setMostrarFormulario(true);
  }

  // Reduz a foto para não armazenar imagens muito grandes.
  async function prepararFoto(uri: string) {
    try {
      const foto = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 450 } }],
        { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      if (!foto.base64) throw new Error("Foto sem dados");
      setImagem(`data:image/jpeg;base64,${foto.base64}`);
      setErro("");
    } catch {
      setErro("Não foi possível preparar esta foto. Tente outra.");
    }
  }

  async function abrirGaleria() {
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.6,
      });
      if (!resultado.canceled) {
        await prepararFoto(resultado.assets[0].uri);
      }
    } catch {
      setErro("Não foi possível abrir a galeria.");
    }
  }

  async function abrirCamera() {
    const resposta = permissao?.granted ? permissao : await pedirPermissao();
    if (!resposta.granted) {
      setErro("Permita o acesso à câmera nas configurações do navegador ou celular.");
      return;
    }
    setErro("");
    setCameraPronta(false);
    setCameraAberta(true);
  }

  async function tirarFoto() {
    if (!cameraPronta) return;
    try {
      const foto = await camera.current?.takePictureAsync({ quality: 0.6 });
      if (foto) {
        await prepararFoto(foto.uri);
        setCameraAberta(false);
      }
    } catch {
      setErro("Não foi possível tirar a foto.");
    }
  }

  async function salvar() {
    const valor = Number(preco.replace(",", "."));
    const minutos = Number(tempo);
    if (!nome.trim() || !restaurante.trim() || !endereco.trim() ||
        imagem === null || !preco.trim() || !tempo.trim() ||
        !Number.isFinite(valor) || valor <= 0 ||
        !Number.isInteger(minutos) || minutos <= 0) {
      setErro("Preencha todos os campos corretamente e adicione uma foto.");
      return;
    }

    const original = pratos.find(item => item.id === editandoId);
    const prato: Dish = {
      ...original,
      id: editandoId || String(Date.now()),
      name: nome.trim(),
      restaurant: restaurante.trim(),
      category: categoria,
      price: valor,
      prepTime: `${minutos} min`,
      address: endereco.trim(),
      distance: original?.distance || "Local",
      image: imagem,
      gallery: original?.image === imagem ? original?.gallery : [imagem],
      description: original?.description || "Prato cadastrado no GastroPulse.",
    };

    const atualizados = editandoId
      ? pratos.map(item => item.id === editandoId ? prato : item)
      : [prato, ...pratos];

    try {
      await salvarPratos(atualizados);
      setPratos(atualizados);
      limparFormulario();
    } catch {
      setErro("Não foi possível salvar. Verifique o espaço de armazenamento.");
    }
  }

  async function excluirPrato(id: string) {
    try {
      const atualizados = pratos.filter(item => item.id !== id);
      await salvarPratos(atualizados);
      setPratos(atualizados);
      setExcluirId(null);
    } catch {
      setErro("Não foi possível excluir o prato.");
    }
  }

  return (
    <SafeAreaView style={styles.tela} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.titulo}>Gerenciar Cardápio</Text>
        <Text style={styles.subtitulo}>Cadastre, edite e exclua pratos.</Text>
        {!carregado && <Text style={styles.cinza}>Carregando cardápio...</Text>}

        <Pressable style={styles.botao} onPress={novoPrato} disabled={!carregado}>
          <Text style={styles.botaoTexto}>+ Novo prato</Text>
        </Pressable>

        {mostrarFormulario && (
          <View style={styles.card}>
            <Text style={styles.secao}>{editandoId ? "Editar prato" : "Cadastrar prato"}</Text>
            <TextInput style={styles.input} placeholder="Nome do prato" value={nome} onChangeText={setNome} />
            <TextInput style={styles.input} placeholder="Nome do estabelecimento" value={restaurante} onChangeText={setRestaurante} />
            <Text style={styles.label}>Categoria</Text>
            <View style={styles.categorias}>
              {CATEGORIES.filter(item => item.id !== "near_you").map(item => (
                <Pressable key={item.id} onPress={() => setCategoria(item.id)}
                  style={[styles.categoria, categoria === item.id && styles.selecionada]}>
                  <Text style={{ color: categoria === item.id ? "white" : Colors.text }}>{item.name}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={styles.input} placeholder="Preço (ex.: 34,90)" value={preco} onChangeText={setPreco} keyboardType="decimal-pad" />
            <TextInput style={styles.input} placeholder="Tempo de preparo em minutos" value={tempo} onChangeText={setTempo} keyboardType="number-pad" />
            <TextInput style={styles.input} placeholder="Endereço do estabelecimento" value={endereco} onChangeText={setEndereco} />

            <Text style={styles.label}>Foto do prato</Text>
            {imagem !== null && (
              <Image source={typeof imagem === "string" ? { uri: imagem } : imagem} style={styles.fotoPreview} />
            )}
            <View style={styles.linhaBotoes}>
              <Pressable style={styles.botaoSecundario} onPress={abrirCamera}>
                <Text style={styles.textoSecundario}>📷 Câmera</Text>
              </Pressable>
              <Pressable style={styles.botaoSecundario} onPress={abrirGaleria}>
                <Text style={styles.textoSecundario}>🖼 Galeria</Text>
              </Pressable>
            </View>

            {cameraAberta && (
              <View style={styles.areaCamera}>
                <CameraView ref={camera} style={styles.camera} facing="back"
                  onCameraReady={() => setCameraPronta(true)} />
                <View style={styles.linhaBotoes}>
                  <Pressable style={styles.botao} onPress={tirarFoto} disabled={!cameraPronta}>
                    <Text style={styles.botaoTexto}>{cameraPronta ? "Tirar foto" : "Abrindo câmera..."}</Text>
                  </Pressable>
                  <Pressable style={styles.botaoSecundario} onPress={() => setCameraAberta(false)}>
                    <Text style={styles.textoSecundario}>Fechar</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {erro !== "" && <Text style={styles.erro}>{erro}</Text>}
            <View style={styles.linhaBotoes}>
              <Pressable style={styles.botao} onPress={salvar}>
                <Text style={styles.botaoTexto}>Salvar prato</Text>
              </Pressable>
              <Pressable style={styles.botaoSecundario} onPress={limparFormulario}>
                <Text style={styles.textoSecundario}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        )}

        <Text style={styles.secao}>Pratos cadastrados ({pratos.length})</Text>
        {pratos.map(prato => (
          <View key={prato.id} style={styles.card}>
            <View style={styles.linhaPrato}>
              <Image source={typeof prato.image === "string" ? { uri: prato.image } : prato.image} style={styles.miniFoto} />
              <View style={{ flex: 1 }}>
                <Text style={styles.nome}>{prato.name}</Text>
                <Text style={styles.cinza}>{prato.restaurant}</Text>
                <Text style={styles.preco}>R$ {prato.price.toFixed(2).replace(".", ",")}</Text>
                <Text style={styles.cinza}>{prato.prepTime}</Text>
              </View>
            </View>
            {excluirId === prato.id ? (
              <View>
                <Text style={styles.erro}>Excluir este prato?</Text>
                <View style={styles.linhaBotoes}>
                  <Pressable style={styles.botao} onPress={() => excluirPrato(prato.id)}><Text style={styles.botaoTexto}>Sim, excluir</Text></Pressable>
                  <Pressable style={styles.botaoSecundario} onPress={() => setExcluirId(null)}><Text style={styles.textoSecundario}>Cancelar</Text></Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.linhaBotoes}>
                <Pressable style={styles.botaoSecundario} onPress={() => editarPrato(prato)}><Text style={styles.textoSecundario}>Editar</Text></Pressable>
                <Pressable style={styles.botaoSecundario} onPress={() => setExcluirId(prato.id)}><Text style={styles.textoSecundario}>Excluir</Text></Pressable>
              </View>
            )}
          </View>
        ))}
        {erro !== "" && !mostrarFormulario && <Text style={styles.erro}>{erro}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Colors.background },
  conteudo: { padding: 16, paddingBottom: 35 },
  titulo: { fontSize: 24, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  subtitulo: { color: Colors.textSecondary, fontSize: 13, marginBottom: 18 },
  secao: { fontSize: 18, fontWeight: "800", color: Colors.text, marginTop: 15, marginBottom: 12 },
  card: { backgroundColor: "white", borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 14, marginBottom: 14 },
  nome: { fontSize: 15, color: Colors.text, fontWeight: "700" },
  cinza: { fontSize: 12, color: Colors.textSecondary, marginTop: 5 },
  preco: { color: Colors.primary, fontSize: 16, fontWeight: "800", marginTop: 5 },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12, fontSize: 14, color: Colors.text, marginBottom: 9 },
  label: { fontSize: 14, fontWeight: "700", color: Colors.text, marginVertical: 8 },
  categorias: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 12 },
  categoria: { paddingVertical: 9, paddingHorizontal: 11, borderRadius: 10, backgroundColor: Colors.surfaceAlt },
  selecionada: { backgroundColor: Colors.primary },
  botao: { paddingVertical: 12, paddingHorizontal: 14, backgroundColor: Colors.primary, alignItems: "center", borderRadius: 10, flex: 1 },
  botaoTexto: { color: "white", fontWeight: "700", fontSize: 13 },
  botaoSecundario: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, alignItems: "center", borderWidth: 1, borderColor: Colors.border, flex: 1 },
  textoSecundario: { color: Colors.primary, fontWeight: "700", fontSize: 13 },
  linhaBotoes: { flexDirection: "row", gap: 8, marginTop: 12 },
  linhaPrato: { flexDirection: "row", gap: 12, marginBottom: 8 },
  miniFoto: { width: 90, height: 90, borderRadius: 12 },
  fotoPreview: { width: "100%", height: 180, borderRadius: 12, marginTop: 8 },
  camera: { height: 260, width: "100%" },
  areaCamera: { marginTop: 12 },
  erro: { color: "#C62828", fontSize: 13, marginTop: 10 },
});
