<script>
  import '../app.css';
  let { children } = $props();
</script>

<svelte:head>
  <title>Detektor AI</title>
</svelte:head>

{@render children()}
