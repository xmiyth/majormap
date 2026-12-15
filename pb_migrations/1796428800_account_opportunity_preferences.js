migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new JSONField({ name: 'opportunityPreferences', maxSize: 10000 }));
  app.save(users);
}, () => {
  throw new Error('Preserve account location and education data. Restore a backup to roll back.');
});
