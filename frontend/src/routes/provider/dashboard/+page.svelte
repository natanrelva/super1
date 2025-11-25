<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';

	let stats = {
		totalServices: 0,
		totalBookings: 0,
		upcomingBookings: 0,
		revenue: 0
	};
	let recentBookings = [];
	let loading = true;

	onMount(async () => {
		if (!$auth.user || $auth.user.role !== 'provider') {
			goto('/login');
			return;
		}
		await loadDashboard();
	});

	async function loadDashboard() {
		loading = true;
		try {
			const [servicesRes, bookingsRes] = await Promise.all([
				api.get('/provider/services'),
				api.get('/provider/bookings')
			]);

			stats.totalServices = servicesRes.services.length;
			stats.totalBookings = bookingsRes.bookings.length;
			
			const today = new Date().toISOString().split('T')[0];
			stats.upcomingBookings = bookingsRes.bookings.filter(
				b => b.booking_date >= today && b.status === 'confirmed'
			).length;
			
			stats.revenue = bookingsRes.bookings
				.filter(b => b.status === 'confirmed')
				.reduce((sum, b) => sum + parseFloat(b.total_price), 0);

			recentBookings = bookingsRes.bookings.slice(0, 5);
		} catch (err) {
			console.error('Error loading dashboard:', err);
		} finally {
			loading = false;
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
</script>

<div class="max-w-7xl mx-auto px-4 py-8">
	<div class="mb-8">
		<h1 class="text-4xl font-bold mb-2">Dashboard</h1>
		<p class="text-gray-600">Bem-vindo, {$auth.user?.name}!</p>
	</div>

	{#if loading}
		<div class="text-center py-12">
			<div class="text-gray-600">Carregando...</div>
		</div>
	{:else}
		<!-- Stats Cards -->
		<div class="grid md:grid-cols-4 gap-6 mb-8">
			<div class="bg-white rounded-lg shadow p-6">
				<div class="text-gray-500 text-sm mb-2">Serviços Cadastrados</div>
				<div class="text-3xl font-bold text-indigo-600">{stats.totalServices}</div>
			</div>

			<div class="bg-white rounded-lg shadow p-6">
				<div class="text-gray-500 text-sm mb-2">Total de Contratações</div>
				<div class="text-3xl font-bold text-green-600">{stats.totalBookings}</div>
			</div>

			<div class="bg-white rounded-lg shadow p-6">
				<div class="text-gray-500 text-sm mb-2">Próximas Contratações</div>
				<div class="text-3xl font-bold text-blue-600">{stats.upcomingBookings}</div>
			</div>

			<div class="bg-white rounded-lg shadow p-6">
				<div class="text-gray-500 text-sm mb-2">Receita Total</div>
				<div class="text-2xl font-bold text-purple-600">{formatPrice(stats.revenue)}</div>
			</div>
		</div>

		<!-- Quick Actions -->
		<div class="grid md:grid-cols-3 gap-6 mb-8">
			<a
				href="/provider/services/new"
				class="bg-indigo-600 text-white rounded-lg shadow p-6 hover:bg-indigo-700 transition-colors text-center"
			>
				<div class="text-4xl mb-2">➕</div>
				<div class="font-semibold text-lg">Criar Novo Serviço</div>
				<div class="text-sm opacity-90 mt-1">Adicione um novo serviço</div>
			</a>

			<a
				href="/provider/services"
				class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-center"
			>
				<div class="text-4xl mb-2">📋</div>
				<div class="font-semibold text-lg">Gerenciar Serviços</div>
				<div class="text-sm text-gray-600 mt-1">Edite seus serviços</div>
			</a>

			<a
				href="/provider/availabilities"
				class="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-center"
			>
				<div class="text-4xl mb-2">📅</div>
				<div class="font-semibold text-lg">Disponibilidades</div>
				<div class="text-sm text-gray-600 mt-1">Configure seus horários</div>
			</a>
		</div>

		<!-- Recent Bookings -->
		<div class="bg-white rounded-lg shadow">
			<div class="p-6 border-b">
				<div class="flex justify-between items-center">
					<h2 class="text-2xl font-bold">Contratações Recentes</h2>
					<a href="/provider/bookings" class="text-indigo-600 hover:text-indigo-700">
						Ver todas →
					</a>
				</div>
			</div>

			{#if recentBookings.length === 0}
				<div class="p-6 text-center text-gray-600">
					Nenhuma contratação ainda
				</div>
			{:else}
				<div class="divide-y">
					{#each recentBookings as booking}
						<div class="p-6 hover:bg-gray-50">
							<div class="flex justify-between items-start">
								<div>
									<div class="font-semibold text-lg">{booking.service_name}</div>
									<div class="text-sm text-gray-600">{booking.variation_name}</div>
									<div class="text-sm text-gray-500 mt-1">
										Cliente: {booking.client_name}
									</div>
								</div>
								<div class="text-right">
									<div class="font-bold text-indigo-600">
										{formatPrice(booking.total_price)}
									</div>
									<div class="text-sm text-gray-600">
										{formatDate(booking.booking_date)} às {booking.start_time}
									</div>
									<span class="inline-block mt-2 px-2 py-1 text-xs rounded {
										booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
										booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
										'bg-gray-100 text-gray-700'
									}">
										{booking.status === 'confirmed' ? 'Confirmado' :
										 booking.status === 'cancelled' ? 'Cancelado' : 'Concluído'}
									</span>
								</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
