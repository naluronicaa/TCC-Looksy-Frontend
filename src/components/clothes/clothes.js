import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { atualizarRoupa, deletarRoupa } from '../../services/clothesService';
import { styles } from '../../styles/clothes-styles';

const usosToArray = (usos) => {
  if (Array.isArray(usos)) return usos;
  if (typeof usos === 'string' && usos.trim()) {
    return usos.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};
const coresToArray = (cor) => {
  if (Array.isArray(cor)) return cor;
  if (typeof cor === 'string' && cor.trim()) {
    return cor.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};

export default function ClothesEditModal({
  visible,
  onClose,
  item,                     
  onSaved,                  
  onDeleted,                
  categoriaList,
  subtipoList,
  corList,
  tecidoList,
  estacaoList,
  generoList,
  faixaEtariaList,
  contextosList,
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nome: '',
    categoria: '',
    subtipo: '',
    cores: [],
    tecido: '',
    estacao_ideal: '',
    usos: [],
    ocasiao_especifica: '',
    genero_uso: '',
    faixa_etaria_uso: '',
    marca: '',
    detalhes: '',
    foto_uri: '',
  });

  useEffect(() => {
    if (!item) return;
    setForm({
      nome: item.nome || '',
      categoria: item.categoria || '',
      subtipo: item.subtipo || '',
      cores: coresToArray(item.cor),
      tecido: item.tecido || '',
      estacao_ideal: item.estacao_ideal || item.estacao || '',
      usos: usosToArray(item.usos),
      ocasiao_especifica: item.ocasiao_especifica || '',
      genero_uso: item.genero_uso || '',
      faixa_etaria_uso: item.faixa_etaria_uso || '',
      marca: item.marca || '',
      detalhes: item.detalhes || '',
      foto_uri: item.foto_uri || '',
    });
  }, [item, visible]);

  const handleChange = (field, value) => setForm((p) => ({ ...p, [field]: value }));

  const toggleUso = (ctx) => {
    setForm((prev) => {
      const has = prev.usos.includes(ctx);
      return { ...prev, usos: has ? prev.usos.filter(u => u !== ctx) : [...prev.usos, ctx] };
    });
  };

  const toggleCor = (cor) => {
    setForm((prev) => {
      const has = prev.cores.includes(cor);
      return { ...prev, cores: has ? prev.cores.filter(c => c !== cor) : [...prev.cores, cor] };
    });
  };

  const handleSave = async () => {
    if (!item?.id) return;
    if (!form.nome.trim()) {
      Alert.alert('Validação', 'Informe ao menos o nome da peça.');
      return;
    }
    try {
      setSaving(true);

      const corTexto = (form.cores && form.cores.length > 0) ? form.cores.join(', ') : '';

      const payload = {
        nome: form.nome.trim(),
        categoria: form.categoria || undefined,
        subtipo: form.subtipo || undefined,
        cor: corTexto || undefined,
        tecido: form.tecido || undefined,
        estacao_ideal: form.estacao_ideal || undefined,
        usos: form.usos,
        ocasiao_especifica: form.ocasiao_especifica || undefined,
        genero_uso: form.genero_uso || undefined,
        faixa_etaria_uso: form.faixa_etaria_uso || undefined,
        marca: form.marca || undefined,
        detalhes: form.detalhes || undefined,
      };

      const resp = await atualizarRoupa(item.id, payload);
      const roupaAtualizada = resp?.roupa || { ...item, ...payload, cor: corTexto };

      onSaved?.(roupaAtualizada);
      setSaving(false);
      Alert.alert('Pronto!', 'Peça atualizada com sucesso.');
      onClose?.();
    } catch (err) {
      setSaving(false);
      Alert.alert('Erro ao atualizar', err?.response?.data?.message || err?.message || 'Falha ao salvar.');
    }
  };

  const handleDelete = async () => {
    if (!item?.id) return;
    Alert.alert('Remover roupa', 'Deseja realmente excluir esta peça?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletarRoupa(item.id);
            onDeleted?.(item.id);
            onClose?.();
          } catch (err) {
            Alert.alert('Erro ao excluir', err?.response?.data?.message || err?.message || 'Falha ao excluir.');
          }
        },
      },
    ]);
  };

  return (
    <Modal visible={!!visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable onPress={() => {}} style={styles.sheet}>
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Editar peça</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#331307" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            <Image
            source={
              form.foto_uri?.startsWith('data:image')
                ? { uri: form.foto_uri }
                : form.img || require('../../../assets/placeholders/clothes-placeholder.jpg')
            }
            style={styles.modalImage}
          />
            <Text style={styles.label}>Nome *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Camiseta - Azul"
              value={form.nome}
              onChangeText={(t) => handleChange('nome', t)}
            />

            <Text style={styles.label}>Categoria</Text>
            <View style={styles.dropdownWrap}>
              <Picker
                selectedValue={form.categoria}
                onValueChange={(v) => handleChange('categoria', v)}
                style={styles.picker}
                mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                dropdownIconColor="#966D46"
              >
                <Picker.Item label="Selecione..." value="" color="#aaa" />
                {categoriaList.map((c) => <Picker.Item key={c} label={c} value={c} />)}
              </Picker>
            </View>

            <Text style={styles.label}>Subtipo</Text>
            <View style={styles.dropdownWrap}>
              <Picker
                selectedValue={form.subtipo}
                onValueChange={(v) => handleChange('subtipo', v)}
                style={styles.picker}
                mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                dropdownIconColor="#966D46"
              >
                <Picker.Item label="Selecione..." value="" color="#aaa" />
                {subtipoList.map((s) => <Picker.Item key={s} label={s} value={s} />)}
              </Picker>
            </View>

            <Text style={styles.label}>Cores (multi)</Text>
            <View style={styles.usosWrap}>
              {corList.map((c) => {
                const active = form.cores.includes(c);
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => toggleCor(c)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={active ? styles.chipTextActive : styles.chipText}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Tecido</Text>
            <View style={styles.dropdownWrap}>
              <Picker
                selectedValue={form.tecido}
                onValueChange={(v) => handleChange('tecido', v)}
                style={styles.picker}
                mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                dropdownIconColor="#966D46"
              >
                <Picker.Item label="Selecione..." value="" color="#aaa" />
                {tecidoList.map((t) => <Picker.Item key={t} label={t} value={t} />)}
              </Picker>
            </View>

            <Text style={styles.label}>Estação ideal</Text>
            <View style={styles.dropdownWrap}>
              <Picker
                selectedValue={form.estacao_ideal}
                onValueChange={(v) => handleChange('estacao_ideal', v)}
                style={styles.picker}
                mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                dropdownIconColor="#966D46"
              >
                <Picker.Item label="Selecione..." value="" color="#aaa" />
                {estacaoList.map((e) => <Picker.Item key={e} label={e} value={e} />)}
              </Picker>
            </View>

            <Text style={styles.label}>Gênero de uso</Text>
            <View style={styles.dropdownWrap}>
              <Picker
                selectedValue={form.genero_uso}
                onValueChange={(v) => handleChange('genero_uso', v)}
                style={styles.picker}
                mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                dropdownIconColor="#966D46"
              >
                <Picker.Item label="Selecione..." value="" color="#aaa" />
                {generoList.map((g) => <Picker.Item key={g} label={g} value={g} />)}
              </Picker>
            </View>

            <Text style={styles.label}>Faixa etária</Text>
            <View style={styles.dropdownWrap}>
              <Picker
                selectedValue={form.faixa_etaria_uso}
                onValueChange={(v) => handleChange('faixa_etaria_uso', v)}
                style={styles.picker}
                mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                dropdownIconColor="#966D46"
              >
                <Picker.Item label="Selecione..." value="" color="#aaa" />
                {faixaEtariaList.map((f) => <Picker.Item key={f} label={f} value={f} />)}
              </Picker>
            </View>

            <Text style={styles.label}>Usos (selecione)</Text>
            <View style={styles.usosWrap}>
              {contextosList.map((ctx) => {
                const active = form.usos.includes(ctx);
                return (
                  <TouchableOpacity
                    key={ctx}
                    onPress={() => toggleUso(ctx)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={active ? styles.chipTextActive : styles.chipText}>
                      {ctx}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Ocasião específica</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Entrevista, casamento..."
              value={form.ocasiao_especifica}
              onChangeText={(t) => handleChange('ocasiao_especifica', t)}
            />

            <Text style={styles.label}>Marca</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Zara"
              value={form.marca}
              onChangeText={(t) => handleChange('marca', t)}
            />

            <Text style={styles.label}>Detalhes</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Gola alta, botões..."
              value={form.detalhes}
              onChangeText={(t) => handleChange('detalhes', t)}
            />

            <View style={styles.actions}>
              <TouchableOpacity style={styles.btn} onPress={onClose} disabled={saving}>
                <Text style={styles.btnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnTextPrimary}>Salvar</Text>}
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} disabled={saving}>
              <Ionicons name="trash-outline" size={18} color="#fff" />
              <Text style={styles.deleteButtonText}>Excluir</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
