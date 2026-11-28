from elasticsearch import Elasticsearch

from app.config.settings import settings

es_client = Elasticsearch(settings.elasticsearch_url)