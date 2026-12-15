migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  // Opportunities creates the account before asking for optional academic details.
  for (const name of ['grade', 'school', 'gpa']) users.fields.getByName(name).required = false;
  app.save(users);
}, () => {
  throw new Error('Accounts may have incomplete academic profiles. Preserve them rather than restoring required fields.');
});
