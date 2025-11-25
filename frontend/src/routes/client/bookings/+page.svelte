<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';
	import ReviewForm from '$lib/components/ReviewForm.svelte';

	let bookings = [];
	let loading = true;
	let filter = 'all';
	let reviewingBooking = null;

	onMount(async () => {
		if (!$auth.user) {
			goto('/login');
			return;
		}
		await loadBookings();
	});

	async function loadBookings() {
		loading = true;
		try {
			const response = await api.get('/client/bookings');
			bookings = response.bookings;
		} catch (err) {
			console.error('Error loading bookings:', err);
		} finally {
			loading = false;
		}
	}

	async function cancelBooking(bookingId) {
		if (!confirm('Tem certeza que deseja cancelar esta contratação?')) {
			return;
		}

		try {
			await api.put(`/bookings/${bookingId}/cancel`);
			await loadBookings();
		} catch (err) {
			alert('Erro ao cancelar: ' + err.message);
		}
	}

	function formatPrice(price) {
		return new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL'
		}).format(price);
	}

	function formatDate(date) {
		return new Date(date + 'T00:00:00').toLocaleDateString('pt-BR');
	}

	$: filteredBookings = bookings.filter(b => {
		const today = new Date().toISOString().split('T')[0];
		if (filter === 'upcoming') {
			return b.booking_date >= today && b.status === 'confirmed';
		}
		if (filter === 'past') {
			return b.booking_date < today || b.status !== 'confirmed';
		}
		return true;
	});
</script>

<div class="max-w-7xl mx-auto px-4 py-8">
	<div class="mb-8">
		<h1 class="text-4xl font-bold mb-4">Minhas Contratações</h1>
		
		<div class="flex gap-2">
			<button
				on:click={() => filter = 'all'}
				class="px-4 py-2 rounded-lg {filter === 'all' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700'}"
			>
				Todas
			</button>
			<button
				on:click={() => filter = 'upcoming'}
				class="px-4 py-2 rounded-lg {filter === 'upcoming' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700'}"
			>
				Próximas
			</button>
			<button
				on:click={() => filter = 'past'}
				class="px-4 py-2 rounded-lg {filter === 'past' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700'}"
			>
				Passadas
			</button>
		</div>
	</div>

	{#if loading}
		<div class="text-center py-12">
			<div class="text-gray-600">Carregando...</div>
		</div>
	{:else if filteredBookings.length === 0}
		<div class="bg-white rounded-lg shadow p-12 text-center">
			<div class="text-gray-600 text-lg mb-4">Nenhuma contratação encontrada</div>
			<a
				href="/services"
				class="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
			>
				Buscar Serviços
			</a>
		</div>
	{:else}
		<div class="space-y-4">
			{#each filteredBookings as booking}
				<div class="bg-white rounded-lg shadow p-6">
					<div class="flex justify-between items-start">
						<div class="flex-1">
							<div class="flex items-center gap-3 mb-2">
								<h3 class="text-xl font-bold">{booking.service_name}</h3>
								<span class="px-3 py-1 text-sm rounded-full {
									booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
									booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
									'bg-gray-100 text-gray-700'
								}">
									{booking.status === 'confirmed' ? 'Confirmado' :
									 booking.status === 'cancelled' ? 'Cancelado' : 'Concluído'}
								</span>
							</div>
							
							<div class="text-gray-600 mb-4">
								<div>{booking.variation_name}</div>
								<div class="text-sm">
									📅 {formatDate(booking.booking_date)} às {booking.start_time} - {booking.end_time}
								</div>
							</div>

							<div class="border-t pt-4">
								<div class="font-semibold mb-1">Prestador</div>
								<div class="text-sm text-gray-600">
									<div>👤 {booking.provider_name}</div>
									{#if booking.provider_phone}
										<div>📱 {booking.provider_phone}</div>
									{/if}
								</div>
							</div>
						</div>

						<div class="text-right ml-6">
							<div class="text-2xl font-bold text-indigo-600 mb-4">
								{formatPrice(booking.total_price)}
							</div>

							<div class="flex flex-col gap-2">
								{#if booking.status === 'confirmed'}
									<button
										on:click={() => cancelBooking(booking.id)}
										class="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm"
									>
										Cancelar
									</button>
								{/if}
								
								{#if booking.status === 'confirmed' && new Date(booking.booking_date) < new Date()}
									<button
										on:click={() => reviewingBooking = booking.id}
										class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
									>
										⭐ Avaliar
									</button>
								{/if}
							</div>
						</div>
					</div>
					
					<!-- Review Form -->
					{#if reviewingBooking === booking.id}
						<div class="mt-4 pt-4 border-t">
							<ReviewForm 
								bookingId={booking.id}
								onSuccess={() => {
									reviewingBooking = null;
									alert('Avaliação enviada com sucesso!');
								}}
							/>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
