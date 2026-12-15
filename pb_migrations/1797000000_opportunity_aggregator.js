migrate(function (app) {
  // Additive: curated records and account/authentication rules are untouched.
  var catalog = app.findCollectionByNameOrId('opportunities');
  catalog.fields.getByName('category').values = ['Hackathons', 'Internships', 'Volunteering', 'Competitions', 'Research', 'Scholarships', 'Summer programs', 'Workshops', 'Courses'];
  catalog.fields.getByName('mode').values = ['online', 'in-person', 'mixed'];
  catalog.fields.getByName('cost').values = ['free', 'paid', 'varies', 'funded', 'unknown'];
  catalog.fields.add(new JSONField({ name: 'aggregatorMeta', maxSize: 50000 }));
  catalog.fields.add(new TextField({ name: 'dedupeKey', max: 100 }));
  catalog.fields.add(new TextField({ name: 'urlKey', max: 100 }));
  catalog.fields.add(new DateField({ name: 'expiresAt' }));
  catalog.addIndex('idx_aggregator_dedupe', true, 'dedupeKey', 'dedupeKey != ""');
  catalog.addIndex('idx_aggregator_url', true, 'urlKey', 'urlKey != ""');
  var visible = 'status = "published" && (source != "majormap-aggregator" || expiresAt > @now)';
  catalog.listRule = visible; catalog.viewRule = visible;
  app.save(catalog);

  var sources = new Collection({ type: 'base', name: 'opportunity_sources', listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null });
  sources.fields.add(new URLField({ name: 'url', required: true }));
  sources.fields.add(new TextField({ name: 'urlKey', required: true, max: 100 }));
  sources.fields.add(new SelectField({ name: 'status', required: true, values: ['pending', 'approved', 'disabled'], maxSelect: 1 }));
  sources.fields.add(new JSONField({ name: 'config', maxSize: 20000 }));
  sources.fields.add(new JSONField({ name: 'lastResult', maxSize: 2000 }));
  for (var name of ['nextRunAt', 'lastAttemptAt', 'lastSuccessAt', 'leaseUntil']) sources.fields.add(new DateField({ name: name }));
  sources.fields.add(new TextField({ name: 'leaseToken', max: 100 }));
  sources.fields.add(new NumberField({ name: 'failures', min: 0 }));
  sources.addIndex('idx_source_url', true, 'urlKey', '');
  sources.addIndex('idx_source_due', false, 'status, nextRunAt', '');
  app.save(sources);

  var state = new Collection({ type: 'base', name: 'opportunity_pipeline_state', listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null });
  state.fields.add(new TextField({ name: 'key', required: true, max: 200 }));
  state.fields.add(new JSONField({ name: 'value', maxSize: 100000 }));
  state.addIndex('idx_pipeline_key', true, 'key', '');
  app.save(state);
}, function () { throw new Error('Preserve opportunity data; restore a database backup to roll back.'); });
