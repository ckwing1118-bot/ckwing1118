Component({
  properties: {
    frames: {
      type: Array,
      value: []
    },
    selectedIndex: {
      type: Number,
      value: -1
    }
  },

  methods: {
    onSelect(e) {
      const index = e.currentTarget.dataset.index;
      this.triggerEvent('select', { index });
    }
  }
});
