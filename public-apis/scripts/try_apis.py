import json
import urllib.parse
import urllib.request


def get(url):
    with urllib.request.urlopen(url, timeout=15) as r:
        return json.load(r)


weather = get("https://api.open-meteo.com/v1/forecast?latitude=51.5&longitude=-0.12&current=temperature_2m,wind_speed_10m")
print("Open-Meteo (London now):", weather["current"]["temperature_2m"], "°C,", weather["current"]["wind_speed_10m"], "km/h wind")

fx = get("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR,EUR,GBP")
print("Frankfurter (1 USD on", fx["date"] + "):", fx["rates"])

holidays = get("https://date.nager.at/api/v3/PublicHolidays/2026/GB")
print("Nager.Date (GB 2026):", len(holidays), "holidays, first:", holidays[0]["date"], holidays[0]["name"])

q = urllib.parse.urlencode({"q": "the pragmatic programmer", "limit": 1, "fields": "title,author_name,first_publish_year"})
book = get("https://openlibrary.org/search.json?" + q)["docs"][0]
print("Open Library:", book["title"], "by", book["author_name"][0], f'({book["first_publish_year"]})')
