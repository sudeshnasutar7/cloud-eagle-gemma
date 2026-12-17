FROM python:3.12-slim
WORKDIR /app
COPY app.py connector.py sandbox.py ./
COPY web/ ./web/
USER 1000:1000
ENV HOST=0.0.0.0 PORT=7860
EXPOSE 7860
CMD ["python", "app.py"]
