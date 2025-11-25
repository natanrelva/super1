<script>
	import { onMount } from 'svelte';
	import { api } from '$lib/api';
	
	export let providerId;
	
	let reviews = [];
	let stats = null;
	let loading = true;
	
	onMount(async () => {
		await loadReviews();
	});
	
	async function loadReviews() {
		loading = true;
		try {
			const response = await api.get(`/providers/${providerId}/reviews`);
			reviews = response.reviews;
			stats = response.stats;
		} catch (err) {
			console.error('Error loading reviews:', err);
		} finally {
			loading = false;
		}
	}
	
	function formatDate(date) {
		return new Date(date).toLocaleDateString('pt-BR');
	}
</script>

<div class="bg-white rounded-lg shadow p-6">
	<h3 class="text-2xl font-bold mb-6">Avaliações</h3>
	
	{#if loading}
		<div class="text-center py-8 text-gray-600">Carregando...</div>
	{:else if stats && parseInt(stats.total_reviews) > 0}
		<!-- Stats Summary -->
		<div class="mb-8 pb-6 border-b">
			<div class="flex items-center gap-6">
				<div class="text-center">
					<div class="text-5xl font-bold text-indigo-600">
						{Number(stats.avg_rating).toFixed(1)}
					</div>
					<div class="text-yellow-400 text-2xl">★★★★★</div>
					<div class="text-sm text-gray-600 mt-1">
						{stats.total_reviews} avaliações
					</div>
				</div>
				
				<div class="flex-1">
					{#each [5, 4, 3, 2, 1] as star}
						{@const count = parseInt(stats[`${['one', 'two', 'three', 'four', 'five'][star-1]}_star${star === 1 ? '' : 's'}`] || 0)}
						{@const percentage = stats.total_reviews > 0 ? (count / stats.total_reviews * 100) : 0}
						<div class="flex items-center gap-2 mb-1">
							<span class="text-sm w-12">{star} ★</span>
							<div class="flex-1 bg-gray-200 rounded-full h-2">
								<div 
									class="bg-yellow-400 h-2 rounded-full" 
									style="width: {percentage}%"
								></div>
							</div>
							<span class="text-sm text-gray-600 w-12 text-right">{count}</span>
						</div>
					{/each}
				</div>
			</div>
		</div>
		
		<!-- Reviews List -->
		<div class="space-y-6">
			{#each reviews as review}
				<div class="border-b pb-6 last:border-b-0">
					<div class="flex items-start justify-between mb-2">
						<div>
							<div class="font-semibold">{review.client_name}</div>
							<div class="text-sm text-gray-500">
								{review.service_name} • {formatDate(review.booking_date)}
							</div>
						</div>
						<div class="text-yellow-400">
							{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
						</div>
					</div>
					{#if review.comment}
						<p class="text-gray-700 mt-2">{review.comment}</p>
					{/if}
					<div class="text-xs text-gray-400 mt-2">
						{formatDate(review.created_at)}
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div class="text-center py-8 text-gray-600">
			Nenhuma avaliação ainda
		</div>
	{/if}
</div>
