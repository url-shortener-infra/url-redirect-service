const UrlClickSchema = {
  tableName: "url_clicks",

  columns: {
    SHORT_CODE: "short_code",
    CLICK_COUNT: "click_count",
  },

  primaryKey: ["short_code"],

  selectFields: ["short_code", "click_count"],
};

module.exports = Object.freeze(UrlClickSchema);
