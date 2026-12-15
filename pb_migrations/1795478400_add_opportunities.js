migrate((app) => {
  const catalog = new Collection({
    type: 'base', name: 'opportunities',
    listRule: 'status = "published"', viewRule: 'status = "published"',
    createRule: null, updateRule: null, deleteRule: null,
  });
  for (const name of ['title', 'organizer', 'source', 'sourceId']) catalog.fields.add(new TextField({ name, required: true, max: 250 }));
  for (const name of ['country', 'city']) catalog.fields.add(new TextField({ name, max: 100 }));
  for (const name of ['description', 'eligibility', 'costDetails']) catalog.fields.add(new TextField({ name, max: 20000 }));
  for (const [name, values] of [
    ['category', ['Hackathons', 'Internships', 'Volunteering', 'Competitions', 'Research', 'Scholarships', 'Summer programs', 'Workshops']],
    ['scope', ['local', 'global']], ['mode', ['online', 'in-person']], ['cost', ['free', 'paid']], ['status', ['draft', 'published', 'archived']],
  ]) catalog.fields.add(new SelectField({ name, required: true, values, maxSelect: 1 }));
  for (const name of ['majors', 'levels']) catalog.fields.add(new JSONField({ name, maxSize: 10000 }));
  for (const name of ['deadline', 'startsAt', 'endsAt', 'importedAt', 'verifiedAt']) catalog.fields.add(new DateField({ name }));
  catalog.fields.add(new URLField({ name: 'officialUrl' }));
  catalog.fields.add(new BoolField({ name: 'isDemo' }));
  catalog.addIndex('idx_opportunity_source', true, 'source, sourceId', '');
  catalog.addIndex('idx_opportunity_feed', false, 'status, scope, mode, deadline', '');
  catalog.addIndex('idx_opportunity_location', false, 'country, city', '');
  app.save(catalog);
}, () => {
  throw new Error('Opportunity catalog data is preserved. Restore a backup to roll back.');
});

