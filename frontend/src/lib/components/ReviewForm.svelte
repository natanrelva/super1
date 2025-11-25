<script>
	import { api } from '$lib/api';
	
	export let bookingId;
	export let onSuccess = () => {};
	
	let rating = 5;
	let comment = '';
	let loading = false;
	let error = '';
	
	async function handleSubmit() {
		loading = true;
		error = '';
		
		try {
			await api.post('/reviews', {
				booking_id: bookingId,
				rating,
				comment: comment.trim() || undefined
			});
			
			onSuccess();
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}
</script>

<div class="bg-white rounded-lg p-6 border">
	<h3 class="text-lg font-semibold mb-4">Avaliar Serviço</h3>
	
	{#if error}
		<div class="mb-4 p-3 bg-red-100 text-red-700 rounded text-sm">
			{error}
		</div>
	{/if}
	
	<form on:submit|preventDefault={handleSubmit}>
		<div class="mb-4">
			<label class="block text-sm font-medium text-gray-700 mb-2">
				Sua avaliação
			</label>
			<div class="flex gap-2">
				{#each [1, 2, 3, 4, 5] as star}
					<button
						type="button"
						on:click={() => rating = star}
						class="text-3xl transition-colors {rating >= star ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-400"
					>
						★
					</button>
				{/each}
			</div>
		</div>
		
		<div class="mb-4">
			<label for="comment" class="block text-sm font-medium text-gray-700 mb-2">
				Comentário (opcional)
			</label>
			<textarea
				id="comment"
				bind:value={comment}
				rows="3"
				class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
				placeholder="Conte como foi sua experiência..."
			></textarea>
		</div>
		
		<button
			type="submit"
			disabled={loading}
			class="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400"
		>
			{loading ? 'Enviando...' : 'Enviar Avaliação'}
		</button>
	</form>
</div>
