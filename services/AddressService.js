const { Address } = require("../models");

exports.addAddress = async (userId, data) => {
  const address = await Address.create({ ...data, userId });
  return address.id;
};

exports.getAddressesByUser = async (userId) => {
  return await Address.findAll({ where: { userId } });
};

exports.updateAddress = async (id, data) => {
  const [updated] = await Address.update(data, { where: { id } });
  return updated > 0;
};

exports.deleteAddress = async (id) => {
  const deleted = await Address.destroy({ where: { id } });
  return deleted > 0;
};

exports.getAddressById = async (id) => {
  return await Address.findByPk(id);
};
