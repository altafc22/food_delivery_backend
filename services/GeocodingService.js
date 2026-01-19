const { Client } = require("@googlemaps/google-maps-services-js");
require("dotenv").config();

const client = new Client({});

exports.reverseGeocode = async (lat, lng) => {
  const response = await client.reverseGeocode({
    params: {
      latlng: [lat, lng],
      key: process.env.GOOGLE_MAPS_KEY,
    },
  });

  if (response.data.results.length === 0) {
    throw new Error("No address found");
  }

  const result = response.data.results[0];
  let streetNumber = "",
    route = "",
    city = "",
    state = "",
    country = "",
    postalCode = "";

  result.address_components.forEach((comp) => {
    if (comp.types.includes("street_number")) streetNumber = comp.long_name;
    if (comp.types.includes("route")) route = comp.long_name;
    if (comp.types.includes("locality")) city = comp.long_name;
    if (comp.types.includes("administrative_area_level_1"))
      state = comp.short_name;
    if (comp.types.includes("country")) country = comp.long_name;
    if (comp.types.includes("postal_code")) postalCode = comp.long_name;
  });

  return {
    addressLine1: `${streetNumber} ${route}`.trim(),
    city,
    state,
    zipCode: postalCode,
    country,
    latitude: lat,
    longitude: lng,
  };
};
