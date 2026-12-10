import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError, request, useQuery } from '@/api/client';
import type { ProductReview } from '@/api/types';
import { useStore } from '@/store/session';
import { Action, Copy, ErrorText, Field, Icon, Loading, RouteAction, Title } from '@/ui/components';
import { color, font, useLayout } from '@/ui/theme';

const scores = [1, 2, 3, 4, 5];

function Stars({ rating }: { rating: number }) {
  return <View style={styles.stars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    {scores.map((score) => <Icon key={score} name={score <= Math.round(rating) ? 'star' : 'star-outline'}
      size={15} tint={score <= Math.round(rating) ? color.bright : color.dim} />)}
  </View>;
}

export function ProductReviews({ slug }: { slug: string }) {
  const path = '/products/' + encodeURIComponent(slug) + '/reviews';
  const reviews = useQuery<ProductReview[]>(path);
  const { user } = useStore();
  const { desktop } = useLayout();
  const [expanded, setExpanded] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [published, setPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const verified = reviews.data?.filter((review) => !review.isDemo) ?? [];
  const average = verified.length ? verified.reduce((total, review) => total + review.rating, 0) / verified.length : null;
  useEffect(() => () => pending.current?.abort(), []);

  async function publish() {
    if (pending.current) return;
    if (!rating || comment.trim().length < 10) {
      setError('Escolha uma nota e escreva ao menos 10 caracteres.');
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setSaving(true);
    setError('');
    try {
      await request<ProductReview>(path, { method: 'POST', body: { rating, comment }, signal: controller.signal });
      setPublished(true);
      setExpanded(false);
      setRating(0);
      setComment('');
      reviews.retry();
    } catch (problem) {
      if (!controller.signal.aborted)
        setError(problem instanceof ApiError ? problem.message : 'Não foi possível publicar a avaliação.');
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return <View style={styles.section}>
    <View style={styles.header}>
      <View style={styles.intro}>
        <Title level={2} style={styles.title}>Avaliações de compradores</Title>
        {average !== null && <View style={styles.rating}><Stars rating={average} />
          <Copy>{average.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 · {verified.length}
            {verified.length === 1 ? ' avaliação verificada' : ' avaliações verificadas'}</Copy></View>}
      </View>
      {!user && <RouteAction href={{ pathname: '/entrar', params: { product: slug } }}
        variant="secondary" compact icon="create-outline" label="Entrar para avaliar" style={styles.inlineButton} />}
      {user && !published && <Action label={expanded ? 'Fechar formulário' : 'Escrever avaliação'} variant="secondary" compact
        icon={expanded ? 'close-outline' : 'create-outline'} style={styles.inlineButton}
        accessibilityState={{ expanded }} disabled={saving} onPress={() => setExpanded(!expanded)} />}
    </View>
    <View style={[styles.body, desktop && expanded && styles.split]}>
      <View style={styles.list}>
        {reviews.loading && <Loading label="Carregando avaliações…" />}
        {reviews.error && <><ErrorText>{reviews.error}</ErrorText>
          <Action compact variant="secondary" label="Tentar novamente" style={styles.inlineButton} onPress={reviews.retry} /></>}
        {reviews.data && verified.length === 0 && <Copy>Este produto ainda não recebeu avaliações verificadas.</Copy>}
        {reviews.data?.map((review) => <View key={review.id} style={styles.review}>
          <View style={styles.header}>
            <Copy style={styles.author}>{review.author}</Copy>
            <Copy style={review.isDemo ? styles.example : styles.verified}>
              {review.isDemo ? 'Exemplo fictício' : 'Compra verificada'}
            </Copy>
          </View>
          <View style={styles.rating}><Stars rating={review.rating} />
            <Copy>{review.rating} de 5</Copy>
            {!review.isDemo && <Copy>· {new Date(review.createdAt).toLocaleDateString('pt-BR')}</Copy>}
          </View>
          <Copy>{review.comment}</Copy>
        </View>)}
        {published && <Copy accessibilityLiveRegion="polite" style={{ color: color.success }}>Avaliação publicada.</Copy>}
      </View>
      {user && expanded && !published && <View style={[styles.form, desktop && styles.formWide]}>
        <Title level={3} style={styles.formTitle}>Conte como foi usar o produto</Title>
        <Copy>A publicação está disponível para quem comprou este item.</Copy>
        <View style={styles.field}>
          <Copy style={styles.author}>Sua nota</Copy>
          <View style={styles.rating}>
            {scores.map((score) => <Action key={score} accessibilityLabel={score + ' de 5'}
              icon={score <= rating ? 'star' : 'star-outline'} aria-pressed={rating === score} variant="secondary"
              style={score <= rating && styles.rated} compact disabled={saving}
              onPress={() => { setRating(score); setError(''); }} />)}
          </View>
          <Copy accessibilityLiveRegion="polite">{rating ? 'Nota selecionada: ' + rating + ' de 5' : 'Escolha de 1 a 5 estrelas.'}</Copy>
        </View>
        <Field multiline label="Comentário" placeholder="O que funcionou bem? O que poderia melhorar?" value={comment} maxLength={1000}
          editable={!saving} style={{ minHeight: 112, textAlignVertical: 'top' }}
          onChangeText={(value) => { setComment(value); setError(''); }} />
        {!!error && <ErrorText>{error}</ErrorText>}
        <Action variant="primary" iconAfter="arrow-forward" style={styles.inlineButton}
          label={saving ? 'Publicando…' : 'Publicar avaliação'} disabled={saving} onPress={publish} />
      </View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 15, padding: 17, borderWidth: 1, borderColor: color.border, borderRadius: 12, backgroundColor: color.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  intro: { flexShrink: 1, gap: 5 },
  title: { fontSize: 24, lineHeight: 30 },
  body: { gap: 15 },
  split: { flexDirection: 'row', alignItems: 'flex-start' },
  list: { flex: 1, minWidth: 0, gap: 9 },
  review: { padding: 12, borderWidth: 1, borderColor: color.border, borderRadius: 9, backgroundColor: color.panel, gap: 5 },
  author: { color: color.text, fontFamily: font.bold },
  rating: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  stars: { flexDirection: 'row', gap: 2 },
  example: { color: color.bright, fontSize: 12 },
  verified: { color: color.success, fontSize: 12 },
  inlineButton: { alignSelf: 'flex-start' },
  form: { gap: 12, padding: 15, backgroundColor: color.background, borderWidth: 1, borderColor: '#4e3d25', borderRadius: 10 },
  formWide: { width: '47%' },
  formTitle: { fontSize: 20, lineHeight: 25 },
  field: { gap: 6 },
  rated: { backgroundColor: '#2a2317', borderColor: color.gold },
});
